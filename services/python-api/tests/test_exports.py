from __future__ import annotations

import hashlib
import io
import json
import struct
import uuid
from pathlib import Path
from zipfile import ZipFile

from app.chart_rendering.chart_specification import ChartSpecification
from app.exports.contracts import (
    ChartExportInput,
    ExportFormat,
    ExportOptions,
    ExportSource,
)
from app.exports.renderers import render_export


def _chart(
    chart_type: str = "bar",
    *,
    hidden_parts: list[str] | None = None,
) -> ChartExportInput:
    return ChartExportInput(
        chart_version_id=uuid.UUID("10000000-0000-0000-0000-000000000001"),
        editor_state={
            "visibility": {
                "hiddenDataIndices": [],
                "hiddenParts": hidden_parts or [],
            }
        },
        name="Revenue momentum",
        rows=[
            {"period": "Q1", "revenue": 10},
            {"period": "Q2", "revenue": 15},
            {"period": "Q3", "revenue": 12},
        ],
        specification=ChartSpecification.model_validate(
            {
                "chartType": chart_type,
                "content": {
                    "insight": "Q2 leads",
                    "subtitle": "FY 2026",
                    "title": "Revenue momentum",
                },
                "datasetVersionId": "20000000-0000-0000-0000-000000000001",
                "encoding": {
                    "series": None,
                    "x": {"field": "period", "type": "category"},
                    "y": [{"field": "revenue", "type": "number"}],
                },
                "style": {
                    "palette": ["#014B63", "#2ED0BF", "#FFCB1E"],
                    "preset": "executive",
                    "showGrid": True,
                    "showLabels": True,
                    "showLegend": False,
                },
                "version": 1,
            }
        ),
    )


def _source(*charts: ChartExportInput) -> ExportSource:
    return ExportSource(
        charts=list(charts or [_chart()]),
        id=uuid.UUID("30000000-0000-0000-0000-000000000001"),
        kind="dashboard",
        project_id=uuid.UUID("40000000-0000-0000-0000-000000000001"),
        title="Executive performance",
    )


def test_svg_and_png_preserve_dimensions_brand_and_transparency() -> None:
    options = ExportOptions(
        width=800,
        height=450,
        transparent_background=True,
        filename="Revenue",
    )
    svg = render_export(_source(), ExportFormat.SVG, options)
    assert svg.media_type == "image/svg+xml"
    assert b'viewBox="0 0 800 450"' in svg.content
    assert b'fill="none"' in svg.content
    assert b"#014B63" in svg.content
    assert b"Revenue momentum" in svg.content

    png = render_export(_source(), ExportFormat.PNG, options)
    assert png.content.startswith(b"\x89PNG\r\n\x1a\n")
    assert struct.unpack(">II", png.content[16:24]) == (800, 450)
    assert png.content[25] == 6  # RGBA preserves transparent-background choice.


def test_pdf_and_html_are_self_contained_dashboard_exports() -> None:
    source = _source(_chart(), _chart("line"))
    pdf = render_export(source, ExportFormat.PDF, ExportOptions())
    assert pdf.content.startswith(b"%PDF-1.7")
    assert pdf.content.endswith(b"%%EOF\n")

    rendered_html = render_export(source, ExportFormat.HTML, ExportOptions())
    assert rendered_html.content.startswith(b"<!doctype html>")
    assert rendered_html.content.count(b"<article") == 2
    assert b"application/json" in rendered_html.content
    assert b"<script src=" not in rendered_html.content
    assert b"chart-version" in rendered_html.content


def test_supported_powerpoint_chart_is_native_and_editable() -> None:
    first = render_export(_source(), ExportFormat.PPTX, ExportOptions())
    second = render_export(_source(), ExportFormat.PPTX, ExportOptions())
    assert first.warnings == []
    with ZipFile(io.BytesIO(first.content)) as archive:
        names = set(archive.namelist())
        assert "ppt/charts/chart1.xml" in names
        assert "ppt/embeddings/chart-data-1.xlsx" in names
        assert "ppt/media/chart-fallback-1.png" not in names
        chart_xml = archive.read("ppt/charts/chart1.xml")
        assert b"<c:chartSpace" in chart_xml
        assert b"<c:externalData" in chart_xml
        assert b'<a:srgbClr val="014B63"' in chart_xml
        with ZipFile(io.BytesIO(archive.read("ppt/embeddings/chart-data-1.xlsx"))) as book:
            assert "xl/worksheets/sheet1.xml" in book.namelist()
    assert hashlib.sha256(first.content).hexdigest() == hashlib.sha256(second.content).hexdigest()


def test_hidden_chart_elements_remain_hidden_in_exported_assets() -> None:
    chart = _chart(hidden_parts=["title", "subtitle", "xAxis", "dataLabels"])
    svg = render_export(_source(chart), ExportFormat.SVG, ExportOptions())
    assert b"Revenue momentum</text>" not in svg.content
    assert b"FY 2026</text>" not in svg.content
    assert b"Q1</text>" not in svg.content

    powerpoint = render_export(_source(chart), ExportFormat.PPTX, ExportOptions())
    with ZipFile(io.BytesIO(powerpoint.content)) as archive:
        chart_xml = archive.read("ppt/charts/chart1.xml")
        assert b"<c:title>" not in chart_xml
        assert b"<c:dLbls>" not in chart_xml


def test_advanced_powerpoint_chart_uses_high_resolution_image_with_warning() -> None:
    rendered = render_export(
        _source(_chart("sankeyFlow")),
        ExportFormat.PPTX,
        ExportOptions(width=800, height=450),
    )
    assert rendered.warnings == [
        "Revenue momentum (sankeyFlow) was exported as a high-resolution image "
        "because PowerPoint has no editable native equivalent."
    ]
    with ZipFile(io.BytesIO(rendered.content)) as archive:
        names = set(archive.namelist())
        assert "ppt/charts/chart1.xml" not in names
        image = archive.read("ppt/media/chart-fallback-1.png")
        assert struct.unpack(">II", image[16:24]) == (2400, 1350)
        assert b"high-resolution image" in archive.read("ppt/slides/slide1.xml")


def test_output_is_reproducible_and_changes_with_brand_or_data() -> None:
    options = ExportOptions(width=640, height=360)
    source = _source()
    first = render_export(source, ExportFormat.SVG, options).content
    assert first == render_export(source, ExportFormat.SVG, options).content
    changed = source.model_copy(deep=True)
    changed.charts[0].rows[0]["revenue"] = 99
    assert first != render_export(changed, ExportFormat.SVG, options).content


def test_approved_golden_export_hashes() -> None:
    expected = json.loads((Path(__file__).parent / "golden" / "export_sha256.json").read_text())
    options = ExportOptions(width=800, height=450, filename="golden")
    actual = {
        output_format.value: hashlib.sha256(
            render_export(_source(), output_format, options).content
        ).hexdigest()
        for output_format in ExportFormat
    }
    actual["pptx-advanced"] = hashlib.sha256(
        render_export(
            _source(_chart("sankeyFlow")),
            ExportFormat.PPTX,
            options,
        ).content
    ).hexdigest()
    assert actual == expected
