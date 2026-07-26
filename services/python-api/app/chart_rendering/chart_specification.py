from __future__ import annotations

import uuid
from enum import StrEnum
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    StrictStr,
    field_validator,
    model_validator,
)


def _to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class ChartContractModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=_to_camel,
        extra="forbid",
        populate_by_name=True,
    )


class ChartType(StrEnum):
    ADVANCED_PIE = "advancedPie"
    AREA = "area"
    BAR = "bar"
    BATTERY_KPI = "batteryKpi"
    BELL = "bell"
    BELL_AREA = "bellArea"
    BUBBLE = "bubble"
    BULLET_KPI = "bulletKpi"
    BUMP_CHART = "bumpChart"
    BUTTERFLY = "butterfly"
    COLUMN_CAPSULE = "columnCapsule"
    COLUMN_STACKED_CREATIVE = "columnStackedCreative"
    COLUMN_WAVE = "columnWave"
    COMBO = "combo"
    CONTROL_CHART = "controlChart"
    CORRELATION = "correlation"
    CREATIVE_AREA = "creativeArea"
    DOUGHNUT = "doughnut"
    DUMBBELL = "dumbbell"
    FUNNEL = "funnel"
    GAUGE_SPEEDOMETER = "gaugeSpeedometer"
    GENDER_PERCENT = "genderPercent"
    GROUPED_BAR = "groupedBar"
    HEAT_MAP = "heatMap"
    HEAT_MAP_MATRIX = "heatMapMatrix"
    HISTOGRAM = "histogram"
    HISTOGRAM_BELL = "histogramBell"
    HORIZONTAL_BAR = "horizontalBar"
    KPI_TILES = "kpiTiles"
    LINE = "line"
    LOLLIPOP = "lollipop"
    MARIMEKKO = "marimekko"
    MATRIX_DOTS = "matrixDots"
    MULTI_RING = "multiRing"
    NESTED_DONUT = "nestedDonut"
    NPS_GAUGE = "npsGauge"
    ORBIT_BUBBLE = "orbitBubble"
    PARETO = "pareto"
    PERCENT_CHANGE = "percentChange"
    PIE = "pie"
    POLAR_AREA = "polarArea"
    PROGRESS_RING = "progressRing"
    PRO_HEAT_MAP = "proHeatMap"
    QUARTILE_BOX = "quartileBox"
    RADAR = "radar"
    RADIAL_BURST = "radialBurst"
    RADIAL_RACE = "radialRace"
    RADIAL_TREEMAP = "radialTreemap"
    ROSE_PIE = "rosePie"
    SANKEY_FLOW = "sankeyFlow"
    SCATTER = "scatter"
    SEMI_DONUT = "semiDonut"
    SLOPE_RIBBON = "slopeRibbon"
    SPAGHETTI = "spaghetti"
    SPIRAL_BAR = "spiralBar"
    STACKED_100 = "stacked100"
    STACKED_AREA = "stackedArea"
    STACKED_BAR = "stackedBar"
    STACKED_HORIZONTAL = "stackedHorizontal"
    THERMO_KPI = "thermoKpi"
    THIN_RING = "thinRing"
    TREEMAP = "treemap"
    VARIANCE_BAR = "varianceBar"
    WAFFLE = "waffle"
    WATERFALL = "waterfall"


class ChartPreset(StrEnum):
    GLASS_AQUA = "glassAqua"
    EXECUTIVE = "executive"
    EDITORIAL = "editorial"
    FINTECH = "fintech"
    PASTEL_MODERN = "pastelModern"
    DARK_GLOW = "darkGlow"
    PRINT_MINIMAL = "printMinimal"
    BOLD_POP = "boldPop"
    CREATIVE_LAB = "creativeLab"
    BOLD = "bold"
    MINIMAL = "minimal"


type EncodingType = Literal["category", "number", "temporal"]
type DatasetFieldType = Literal["boolean", "integer", "number", "text"]
type ChartBindingIssueCode = Literal["INCOMPATIBLE_FIELD_TYPE", "UNKNOWN_FIELD"]
type HexColor = Annotated[StrictStr, Field(pattern=r"^#[0-9a-fA-F]{6}$")]


class ChartFieldEncoding(ChartContractModel):
    field: StrictStr = Field(min_length=1, max_length=120)
    type: EncodingType

    @field_validator("field")
    @classmethod
    def validate_field_name(cls, value: str) -> str:
        if value != value.strip() or any(
            ord(character) < 32 or ord(character) == 127 for character in value
        ):
            raise ValueError(
                "Field names cannot have surrounding whitespace or control characters."
            )
        return value


class ChartEncoding(ChartContractModel):
    x: ChartFieldEncoding
    y: list[ChartFieldEncoding] = Field(min_length=1, max_length=16)
    series: ChartFieldEncoding | None

    @model_validator(mode="after")
    def validate_distinct_fields(self) -> ChartEncoding:
        fields = [self.x.field, *(item.field for item in self.y)]
        if self.series is not None:
            fields.append(self.series.field)
        if len(fields) != len(set(fields)):
            raise ValueError("Each field can be encoded only once.")
        return self


class ChartStyle(ChartContractModel):
    lock_brand_colors: StrictBool | None = None
    palette: list[HexColor] | None = Field(default=None, min_length=1, max_length=12)
    preset: ChartPreset | None = None
    show_grid: StrictBool | None = None
    show_labels: StrictBool | None = None
    show_legend: StrictBool | None = None


class ChartContent(ChartContractModel):
    insight: StrictStr = Field(max_length=500)
    subtitle: StrictStr = Field(max_length=500)
    title: StrictStr = Field(min_length=1, max_length=200)

    @field_validator("insight", "subtitle", "title")
    @classmethod
    def validate_content(cls, value: str) -> str:
        forbidden = {
            character
            for character in value
            if ord(character) in {*range(0, 9), 11, 12, *range(14, 32), 127}
        }
        if forbidden:
            raise ValueError("Content cannot contain control characters.")
        return value


class ChartSpecification(ChartContractModel):
    version: Literal[1]
    chart_type: ChartType
    dataset_version_id: uuid.UUID
    encoding: ChartEncoding
    style: ChartStyle
    content: ChartContent


class DatasetFieldSchema(ChartContractModel):
    inferred_type: DatasetFieldType
    name: StrictStr
    nullable: StrictBool
    source_name: StrictStr


class ChartBindingIssue(ChartContractModel):
    code: ChartBindingIssueCode
    field: str
    path: str


_COMPATIBLE_TYPES: dict[EncodingType, frozenset[DatasetFieldType]] = {
    "category": frozenset({"boolean", "integer", "number", "text"}),
    "number": frozenset({"integer", "number"}),
    # Phase 8 represents normalized date-like values as safe text.
    "temporal": frozenset({"text"}),
}


def validate_chart_dataset_bindings(
    specification: ChartSpecification,
    dataset_schema: list[DatasetFieldSchema],
) -> list[ChartBindingIssue]:
    fields = {field.name: field for field in dataset_schema}
    located = [
        ("encoding.x", specification.encoding.x),
        *[
            (f"encoding.y[{index}]", encoding)
            for index, encoding in enumerate(specification.encoding.y)
        ],
    ]
    if specification.encoding.series is not None:
        located.append(("encoding.series", specification.encoding.series))

    issues: list[ChartBindingIssue] = []
    for path, encoding in located:
        dataset_field = fields.get(encoding.field)
        if dataset_field is None:
            issues.append(
                ChartBindingIssue(
                    code="UNKNOWN_FIELD",
                    field=encoding.field,
                    path=path,
                )
            )
            continue
        if dataset_field.inferred_type not in _COMPATIBLE_TYPES[encoding.type]:
            issues.append(
                ChartBindingIssue(
                    code="INCOMPATIBLE_FIELD_TYPE",
                    field=encoding.field,
                    path=path,
                )
            )
    return issues
