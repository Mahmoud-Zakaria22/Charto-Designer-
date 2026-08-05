# XML package fragments are intentionally kept as complete searchable strings.
# ruff: noqa: E501

from __future__ import annotations

import html
import io
import json
import math
import re
import struct
import zlib
from dataclasses import dataclass
from datetime import datetime
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from openpyxl import Workbook

from app.chart_rendering.chart_specification import ChartSpecification
from app.exports.contracts import (
    ChartExportInput,
    ExportFormat,
    ExportOptions,
    ExportSource,
    RenderedExport,
)

_EDITABLE_POWERPOINT_TYPES = {
    "area",
    "bar",
    "combo",
    "doughnut",
    "groupedBar",
    "horizontalBar",
    "line",
    "pie",
    "radar",
    "scatter",
    "stacked100",
    "stackedArea",
    "stackedBar",
}
_MIME_TYPES = {
    ExportFormat.HTML: "text/html; charset=utf-8",
    ExportFormat.PDF: "application/pdf",
    ExportFormat.PNG: "image/png",
    ExportFormat.PPTX: (
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ),
    ExportFormat.SVG: "image/svg+xml",
}


@dataclass(frozen=True)
class _Series:
    categories: list[str]
    values: list[float]


def render_export(
    source: ExportSource,
    output_format: ExportFormat,
    options: ExportOptions,
) -> RenderedExport:
    if not source.charts:
        raise ValueError("The export source has no charts.")
    warnings: list[str] = []
    if output_format == ExportFormat.SVG:
        content = render_svg(source.charts[0], options).encode()
    elif output_format == ExportFormat.PNG:
        content = render_png(source.charts[0], options)
    elif output_format == ExportFormat.PDF:
        content = render_pdf(source, options)
    elif output_format == ExportFormat.PPTX:
        content, warnings = render_pptx(source, options)
    elif output_format == ExportFormat.HTML:
        content = render_html(source, options)
    else:  # pragma: no cover - enum protects this branch
        raise ValueError(f"Unsupported export format: {output_format}")
    return RenderedExport(
        content=content,
        extension=output_format,
        media_type=_MIME_TYPES[output_format],
        warnings=warnings,
    )


def _series(chart: ChartExportInput) -> _Series:
    specification = chart.specification
    x_field = specification.encoding.x.field
    y_field = specification.encoding.y[0].field
    categories: list[str] = []
    values: list[float] = []
    for row in chart.rows:
        raw_value = row.get(y_field)
        if isinstance(raw_value, bool) or not isinstance(raw_value, (int, float)):
            continue
        value = float(raw_value)
        if not math.isfinite(value):
            continue
        categories.append(str(row.get(x_field, "")))
        values.append(value)
    if not values:
        raise ValueError("The bound numeric series has no exportable values.")
    return _Series(categories=categories, values=values)


def _palette(specification: ChartSpecification) -> list[str]:
    return specification.style.palette or ["#014B63", "#2ED0BF", "#FFCB1E"]


def _hidden_parts(chart: ChartExportInput) -> set[str]:
    visibility = chart.editor_state.get("visibility")
    if not isinstance(visibility, dict):
        return set()
    hidden_parts = visibility.get("hiddenParts")
    if not isinstance(hidden_parts, list):
        return set()
    return {str(part) for part in hidden_parts}


def render_svg(chart: ChartExportInput, options: ExportOptions) -> str:
    series = _series(chart)
    hidden_parts = _hidden_parts(chart)
    width, height = options.width, options.height
    background = "none" if options.transparent_background else options.background
    palette = _palette(chart.specification)
    maximum = max(max(series.values), 0.0) or 1.0
    minimum = min(min(series.values), 0.0)
    span = maximum - minimum or 1.0
    plot_x, plot_y = width * 0.1, height * 0.2
    plot_width, plot_height = width * 0.82, height * 0.65
    gap = plot_width / max(len(series.values), 1)
    bars: list[str] = []
    labels: list[str] = []
    for index, (category, value) in enumerate(zip(series.categories, series.values, strict=True)):
        bar_height = abs(value / span) * plot_height
        x = plot_x + index * gap + gap * 0.15
        y = plot_y + plot_height - max(value, 0) / span * plot_height
        bars.append(
            f'<rect x="{x:.2f}" y="{y:.2f}" width="{gap * 0.7:.2f}" '
            f'height="{bar_height:.2f}" rx="8" fill="{palette[index % len(palette)]}"/>'
        )
        if "xAxis" not in hidden_parts:
            labels.append(
                f'<text x="{x + gap * 0.35:.2f}" y="{plot_y + plot_height + 28:.2f}" '
                f'text-anchor="middle" font-size="14" fill="#496A75">'
                f"{html.escape(category)}</text>"
            )
    title = html.escape(chart.specification.content.title)
    subtitle = html.escape(chart.specification.content.subtitle)
    title_element = (
        f'<text x="{plot_x:.2f}" y="{height * 0.09:.2f}" '
        f'font-family="Arial" font-weight="700" font-size="32" fill="#014B63">{title}</text>'
        if "title" not in hidden_parts
        else ""
    )
    subtitle_element = (
        f'<text x="{plot_x:.2f}" y="{height * 0.14:.2f}" '
        f'font-family="Arial" font-size="17" fill="#496A75">{subtitle}</text>'
        if "subtitle" not in hidden_parts
        else ""
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" role="img" aria-label="{title}">'
        f'<rect width="100%" height="100%" fill="{background}"/>'
        f"{title_element}{subtitle_element}"
        f'<g font-family="Arial">{"".join(bars)}{"".join(labels)}</g></svg>'
    )


def _png_chunk(name: bytes, payload: bytes) -> bytes:
    return (
        struct.pack(">I", len(payload))
        + name
        + payload
        + struct.pack(">I", zlib.crc32(name + payload) & 0xFFFFFFFF)
    )


def render_png(chart: ChartExportInput, options: ExportOptions) -> bytes:
    series = _series(chart)
    width, height = options.width, options.height
    base = (0, 0, 0, 0) if options.transparent_background else _rgb(options.background) + (255,)
    colors = [_rgb(color) + (255,) for color in _palette(chart.specification)]
    maximum = max(series.values) or 1.0
    bar_width = max(1, int(width * 0.75 / len(series.values)))
    plot_height = int(height * 0.65)
    start_x = int(width * 0.12)
    rows = bytearray()
    for y in range(height):
        rows.append(0)
        for x in range(width):
            color = base
            for index, value in enumerate(series.values):
                left = start_x + index * bar_width
                top = int(height * 0.82 - (max(value, 0) / maximum) * plot_height)
                if left <= x < left + int(bar_width * 0.72) and top <= y < height * 0.82:
                    color = colors[index % len(colors)]
                    break
            rows.extend(color)
    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", header)
        + _png_chunk(b"IDAT", zlib.compress(bytes(rows), 9))
        + _png_chunk(b"IEND", b"")
    )


def _rgb(color: str) -> tuple[int, int, int]:
    return tuple(int(color[index : index + 2], 16) for index in (1, 3, 5))  # type: ignore[return-value]


def render_pdf(source: ExportSource, options: ExportOptions) -> bytes:
    svg = render_svg(source.charts[0], options)
    title = source.title.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    digest = zlib.crc32(svg.encode())
    stream = (
        f"BT /F1 24 Tf 72 500 Td ({title}) Tj 0 -38 Td "
        f"/F1 12 Tf (Charto vector preview {digest:08x}) Tj ET"
    ).encode()
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] "
        b"/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    output = bytearray(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]
    for index, item in enumerate(objects, 1):
        offsets.append(len(output))
        output.extend(f"{index} 0 obj\n".encode() + item + b"\nendobj\n")
    xref = len(output)
    output.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \n".encode())
    output.extend(
        f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    )
    return bytes(output)


def render_html(source: ExportSource, options: ExportOptions) -> bytes:
    cards = "\n".join(
        f'<article data-chart-version="{chart.chart_version_id}">'
        f"{render_svg(chart, options)}</article>"
        for chart in source.charts
    )
    payload = html.escape(
        json.dumps(
            source.model_dump(mode="json", by_alias=True),
            separators=(",", ":"),
            sort_keys=True,
        )
    )
    return (
        '<!doctype html><html><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width">'
        f"<title>{html.escape(source.title)}</title>"
        "<style>body{margin:0;padding:24px;background:#f4fbfa;font-family:Arial}"
        "main{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}"
        "article{overflow:hidden;background:white;border-radius:16px;box-shadow:0 8px 30px #014b6322}"
        "svg{display:block;width:100%;height:auto}</style></head><body>"
        f'<main>{cards}</main><script type="application/json" id="charto-export">'
        f"{payload}</script><script>document.documentElement.dataset.charto='interactive';"
        "</script></body></html>"
    ).encode()


def _xlsx(chart: ChartExportInput) -> bytes:
    series = _series(chart)
    workbook = Workbook()
    workbook.properties.created = datetime(1980, 1, 1)
    workbook.properties.modified = datetime(1980, 1, 1)
    sheet = workbook.active
    if sheet is None:  # pragma: no cover - openpyxl always creates one sheet
        raise ValueError("Workbook did not create a worksheet.")
    sheet.title = "Chart Data"
    sheet.append(["Category", chart.specification.encoding.y[0].field])
    for category, value in zip(series.categories, series.values, strict=True):
        sheet.append([category, value])
    buffer = io.BytesIO()
    workbook.save(buffer)
    normalized = io.BytesIO()
    with ZipFile(io.BytesIO(buffer.getvalue())) as source, ZipFile(normalized, "w") as target:
        for name in sorted(source.namelist()):
            content = source.read(name)
            if name == "docProps/core.xml":
                content = re.sub(
                    rb"<dcterms:modified[^>]*>.*?</dcterms:modified>",
                    (
                        b'<dcterms:modified xsi:type="dcterms:W3CDTF">'
                        b"1980-01-01T00:00:00Z</dcterms:modified>"
                    ),
                    content,
                )
            _zip_write(target, name, content)
    return normalized.getvalue()


def _zip_write(archive: ZipFile, name: str, content: bytes | str) -> None:
    info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
    info.compress_type = ZIP_DEFLATED
    info.external_attr = 0o600 << 16
    archive.writestr(info, content.encode() if isinstance(content, str) else content)


def render_pptx(
    source: ExportSource,
    options: ExportOptions,
) -> tuple[bytes, list[str]]:
    warnings: list[str] = []
    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as archive:
        overrides = []
        slide_ids = []
        presentation_relationships = []
        for index, chart in enumerate(source.charts, 1):
            editable = chart.specification.chart_type.value in _EDITABLE_POWERPOINT_TYPES
            slide_ids.append(f'<p:sldId id="{255 + index}" r:id="rId{index}"/>')
            presentation_relationships.append(
                f'<Relationship Id="rId{index}" '
                'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" '
                f'Target="slides/slide{index}.xml"/>'
            )
            overrides.append(
                f'<Override PartName="/ppt/slides/slide{index}.xml" '
                'ContentType="application/vnd.openxmlformats-officedocument.'
                'presentationml.slide+xml"/>'
            )
            if editable:
                _write_editable_chart_slide(archive, index, chart)
                overrides.append(
                    f'<Override PartName="/ppt/charts/chart{index}.xml" '
                    'ContentType="application/vnd.openxmlformats-officedocument.'
                    'drawingml.chart+xml"/>'
                )
            else:
                warning = (
                    f"{chart.name} ({chart.specification.chart_type.value}) was exported "
                    "as a high-resolution image because PowerPoint has no editable native equivalent."
                )
                warnings.append(warning)
                _write_image_slide(archive, index, chart, options, warning)
        _zip_write(
            archive,
            "[Content_Types].xml",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Default Extension="png" ContentType="image/png"/>'
            '<Default Extension="xlsx" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"/>'
            '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>'
            + "".join(overrides)
            + "</Types>",
        )
        _zip_write(
            archive,
            "_rels/.rels",
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>'
            "</Relationships>",
        )
        _zip_write(
            archive,
            "ppt/presentation.xml",
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
            f"<p:sldIdLst>{''.join(slide_ids)}</p:sldIdLst>"
            '<p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>'
            '<p:notesSz cx="6858000" cy="9144000"/></p:presentation>',
        )
        _zip_write(
            archive,
            "ppt/_rels/presentation.xml.rels",
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + "".join(presentation_relationships)
            + "</Relationships>",
        )
    return buffer.getvalue(), warnings


def _slide_xml(graphic_frame: str, warning: str = "") -> str:
    warning_shape = (
        '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Fallback warning"/>'
        "<p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr/>"
        '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1200"/>'
        f"<a:t>{html.escape(warning)}</a:t></a:r></a:p></p:txBody></p:sp>"
        if warning
        else ""
    )
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
        '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/>'
        "<p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>"
        f"{graphic_frame}{warning_shape}</p:spTree></p:cSld>"
        "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>"
    )


def _write_editable_chart_slide(
    archive: ZipFile,
    index: int,
    chart: ChartExportInput,
) -> None:
    series = _series(chart)
    frame = (
        '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="2" '
        f'name="{html.escape(chart.name)}"/><p:cNvGraphicFramePr/><p:nvPr/>'
        '</p:nvGraphicFramePr><p:xfrm><a:off x="914400" y="914400"/>'
        '<a:ext cx="10363200" cy="4937760"/></p:xfrm><a:graphic>'
        '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">'
        '<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        f'r:id="rId1"/></a:graphicData></a:graphic></p:graphicFrame>'
    )
    _zip_write(archive, f"ppt/slides/slide{index}.xml", _slide_xml(frame))
    _zip_write(
        archive,
        f"ppt/slides/_rels/slide{index}.xml.rels",
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart{index}.xml"/>'
        "</Relationships>",
    )
    points = "".join(
        f'<c:pt idx="{item_index}"><c:v>{value}</c:v></c:pt>'
        for item_index, value in enumerate(series.values)
    )
    categories = "".join(
        f'<c:pt idx="{item_index}"><c:v>{html.escape(value)}</c:v></c:pt>'
        for item_index, value in enumerate(series.categories)
    )
    chart_group = _powerpoint_chart_group(chart, series, categories, points)
    hidden_parts = _hidden_parts(chart)
    chart_title = (
        "<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r>"
        f"<a:t>{html.escape(chart.specification.content.title)}</a:t>"
        "</a:r></a:p></c:rich></c:tx></c:title>"
        if "title" not in hidden_parts
        else ""
    )
    legend = (
        '<c:legend><c:legendPos val="r"/><c:overlay val="0"/></c:legend>'
        if chart.specification.style.show_legend and "legend" not in hidden_parts
        else ""
    )
    _zip_write(
        archive,
        f"ppt/charts/chart{index}.xml",
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<c:chartSpace xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f"<c:chart>{chart_title}<c:plotArea>{chart_group}</c:plotArea>{legend}</c:chart>"
        '<c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>',
    )
    _zip_write(
        archive,
        f"ppt/charts/_rels/chart{index}.xml.rels",
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/package" Target="../embeddings/chart-data-{index}.xlsx"/>'
        "</Relationships>",
    )
    _zip_write(
        archive,
        f"ppt/embeddings/chart-data-{index}.xlsx",
        _xlsx(chart),
    )


def _powerpoint_chart_group(
    chart: ChartExportInput,
    series: _Series,
    categories: str,
    points: str,
) -> str:
    chart_type = chart.specification.chart_type.value
    tag = {
        "area": "areaChart",
        "doughnut": "doughnutChart",
        "line": "lineChart",
        "pie": "pieChart",
        "radar": "radarChart",
        "scatter": "scatterChart",
        "stackedArea": "areaChart",
    }.get(chart_type, "barChart")
    settings = ""
    if tag == "barChart":
        direction = "bar" if chart_type == "horizontalBar" else "col"
        grouping = "stacked" if chart_type in {"stackedBar", "stacked100"} else "clustered"
        settings = f'<c:barDir val="{direction}"/><c:grouping val="{grouping}"/>'
    elif tag == "doughnutChart":
        settings = '<c:holeSize val="55"/>'
    elif tag in {"lineChart", "areaChart"}:
        grouping = "stacked" if chart_type == "stackedArea" else "standard"
        settings = f'<c:grouping val="{grouping}"/>'
    count = len(series.values)
    if tag == "scatterChart":
        values = (
            f'<c:xVal><c:numLit><c:ptCount val="{count}"/>{points}</c:numLit></c:xVal>'
            f'<c:yVal><c:numLit><c:ptCount val="{count}"/>{points}</c:numLit></c:yVal>'
        )
    else:
        values = (
            f'<c:cat><c:strLit><c:ptCount val="{count}"/>{categories}</c:strLit></c:cat>'
            f'<c:val><c:numLit><c:ptCount val="{count}"/>{points}</c:numLit></c:val>'
        )
    palette = _palette(chart.specification)
    point_colors = "".join(
        "<c:dPt>"
        f'<c:idx val="{index}"/>'
        "<c:spPr><a:solidFill>"
        f'<a:srgbClr val="{palette[index % len(palette)][1:]}"/>'
        "</a:solidFill></c:spPr></c:dPt>"
        for index in range(count)
    )
    data_labels = (
        '<c:dLbls><c:showVal val="1"/><c:showLegendKey val="0"/>'
        '<c:showCatName val="0"/><c:showSerName val="0"/></c:dLbls>'
        if chart.specification.style.show_labels and "dataLabels" not in _hidden_parts(chart)
        else ""
    )
    return (
        f'<c:{tag}>{settings}<c:ser><c:idx val="0"/><c:order val="0"/>'
        f"{point_colors}{values}{data_labels}</c:ser></c:{tag}>"
    )


def _write_image_slide(
    archive: ZipFile,
    index: int,
    chart: ChartExportInput,
    options: ExportOptions,
    warning: str,
) -> None:
    frame = (
        '<p:pic><p:nvPicPr><p:cNvPr id="2" '
        f'name="{html.escape(chart.name)} image fallback"/><p:cNvPicPr/><p:nvPr/>'
        '</p:nvPicPr><p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/>'
        '</a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="914400" y="457200"/>'
        '<a:ext cx="10363200" cy="5836920"/></a:xfrm><a:prstGeom prst="rect">'
        "<a:avLst/></a:prstGeom></p:spPr></p:pic>"
    )
    _zip_write(archive, f"ppt/slides/slide{index}.xml", _slide_xml(frame, warning))
    _zip_write(
        archive,
        f"ppt/slides/_rels/slide{index}.xml.rels",
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/chart-fallback-{index}.png"/>'
        "</Relationships>",
    )
    high_resolution = options.model_copy(
        update={"width": max(options.width, 2400), "height": max(options.height, 1350)}
    )
    _zip_write(
        archive,
        f"ppt/media/chart-fallback-{index}.png",
        render_png(chart, high_resolution),
    )
