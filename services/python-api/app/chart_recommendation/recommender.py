from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from app.chart_recommendation.contracts import (
    ChartRecommendation,
    DatasetProfile,
    NormalizedRecommendationDataset,
    RecommendationResponse,
)
from app.chart_recommendation.profiling import profile_dataset
from app.chart_rendering.chart_specification import ChartType

RECOMMENDATION_RULES_VERSION = "1.0.0"
MAX_RECOMMENDATIONS = 5


@dataclass(frozen=True)
class _Candidate:
    chart_type: ChartType
    score: float
    reason: str
    warnings: tuple[str, ...] = ()


type CandidateAdder = Callable[[_Candidate], None]


def recommend_charts(dataset: NormalizedRecommendationDataset) -> RecommendationResponse:
    profile = profile_dataset(dataset)
    candidates: dict[ChartType, _Candidate] = {}

    def add(candidate: _Candidate) -> None:
        current = candidates.get(candidate.chart_type)
        if current is None or candidate.score > current.score:
            candidates[candidate.chart_type] = candidate

    _add_time_candidates(profile, add)
    _add_target_and_kpi_candidates(profile, add)
    _add_sign_candidates(profile, add)
    _add_correlation_candidates(profile, add)
    _add_percentage_candidates(profile, add)
    _add_multi_series_candidates(profile, add)
    _add_part_to_whole_candidates(profile, add)
    _add_distribution_candidates(profile, add)
    _add_category_candidates(profile, add)

    global_warnings = _profile_warnings(profile)
    ranked = sorted(
        candidates.values(),
        key=lambda candidate: (-candidate.score, candidate.chart_type.value),
    )[:MAX_RECOMMENDATIONS]
    recommendations = [
        ChartRecommendation(
            chart_type=candidate.chart_type,
            score=round(candidate.score, 4),
            reason=candidate.reason,
            warnings=list(dict.fromkeys((*candidate.warnings, *global_warnings))),
        )
        for candidate in ranked
    ]
    return RecommendationResponse(
        dataset_version_id=dataset.dataset_version_id,
        rules_version=RECOMMENDATION_RULES_VERSION,
        profile=profile,
        recommendations=recommendations,
    )


def _add_time_candidates(profile: DatasetProfile, add: CandidateAdder) -> None:
    if not profile.temporal_columns or not profile.numeric_columns:
        return
    append = add
    period = profile.temporal_columns[0]
    measures = profile.numeric_columns
    if len(measures) >= 2:
        append(
            _Candidate(
                ChartType.STACKED_AREA,
                0.98,
                f"{period} is temporal and {len(measures)} numeric measures show a changing "
                "total and mix over time.",
            )
        )
        append(
            _Candidate(
                ChartType.COMBO,
                0.91,
                f"{period} orders the observations over time and a combo chart can compare "
                "measures with different emphasis.",
            )
        )
    else:
        append(
            _Candidate(
                ChartType.LINE,
                0.98,
                f"{period} is a temporal field with one continuous measure, so a line chart "
                "shows the trend clearly.",
            )
        )
        append(
            _Candidate(
                ChartType.AREA,
                0.87,
                f"{period} provides a reliable time order and an area chart can emphasize "
                "the magnitude of the trend.",
            )
        )


def _add_target_and_kpi_candidates(
    profile: DatasetProfile,
    add: CandidateAdder,
) -> None:
    append = add
    target = next(iter(profile.target_fields), None)
    measures = [field for field in profile.numeric_columns if field != target]
    if target and measures:
        if profile.row_count <= 3:
            append(
                _Candidate(
                    ChartType.BULLET_KPI,
                    0.99,
                    f"{target} is a target field and {measures[0]} is the observed measure, "
                    "so a bullet KPI shows performance against the goal.",
                )
            )
        else:
            append(
                _Candidate(
                    ChartType.VARIANCE_BAR,
                    0.93,
                    f"{target} provides a benchmark for {measures[0]}, so variance bars make "
                    "the gaps explicit.",
                )
            )
    if 0 < profile.row_count <= 3 and profile.numeric_columns:
        append(
            _Candidate(
                ChartType.KPI_TILES,
                0.96,
                f"Only {profile.row_count} observation"
                f"{' is' if profile.row_count == 1 else 's are'} present, so KPI tiles are "
                "clearer than a dense chart.",
            )
        )
    if profile.percentage_fields and profile.row_count <= 3:
        append(
            _Candidate(
                ChartType.PROGRESS_RING,
                0.9,
                f"{profile.percentage_fields[0]} is percentage-like, so a progress ring can "
                "show completion at a glance.",
            )
        )


def _add_sign_candidates(profile: DatasetProfile, add: CandidateAdder) -> None:
    if (
        not profile.has_negative_values
        or len(profile.numeric_columns) != 1
        or not profile.categorical_columns
    ):
        return
    append = add
    field = profile.numeric_columns[0]
    append(
        _Candidate(
            ChartType.WATERFALL,
            0.97,
            f"{field} contains positive and negative contributions, so a waterfall explains "
            "how they build to the net result.",
        )
    )
    append(
        _Candidate(
            ChartType.VARIANCE_BAR,
            0.88,
            f"{field} crosses zero, so variance bars can separate favorable and unfavorable "
            "categories.",
        )
    )


def _add_correlation_candidates(
    profile: DatasetProfile,
    add: CandidateAdder,
) -> None:
    if not profile.correlation_pairs:
        return
    append = add
    pair = sorted(
        profile.correlation_pairs,
        key=lambda value: (-abs(value.coefficient), -value.observations, value.left, value.right),
    )[0]
    strength = abs(pair.coefficient)
    warnings = (
        ("The sampled relationship is weak; do not imply causation.",)
        if strength < 0.35
        else ("Correlation does not establish causation.",)
    )
    append(
        _Candidate(
            ChartType.SCATTER,
            0.97 if strength >= 0.35 else 0.9,
            f"{pair.left} and {pair.right} provide {pair.observations} paired numeric "
            f"observations (r={pair.coefficient:.2f}), so a scatter chart tests their "
            "relationship.",
            warnings,
        )
    )
    append(
        _Candidate(
            ChartType.CORRELATION,
            0.89,
            f"{pair.left} and {pair.right} form a valid numeric pair for a correlation view.",
            warnings,
        )
    )
    if len(profile.numeric_columns) >= 3:
        append(
            _Candidate(
                ChartType.BUBBLE,
                0.84,
                "Three or more numeric fields allow two axes plus a meaningful size encoding.",
                ("Confirm that the third measure is meaningful as marker area.",),
            )
        )


def _add_percentage_candidates(
    profile: DatasetProfile,
    add: CandidateAdder,
) -> None:
    if len(profile.percentage_fields) < 2 or not profile.categorical_columns:
        return
    add(
        _Candidate(
            ChartType.STACKED_100,
            0.97,
            f"{len(profile.percentage_fields)} percentage fields across categories are suited "
            "to a 100% stacked comparison.",
            ("Verify that each category's percentages use the same denominator.",),
        )
    )


def _add_multi_series_candidates(
    profile: DatasetProfile,
    add: CandidateAdder,
) -> None:
    if not profile.multi_series_suitable:
        return
    append = add
    count = len(profile.numeric_columns)
    append(
        _Candidate(
            ChartType.GROUPED_BAR,
            0.95,
            f"A categorical field and {count} numeric measures compare cleanly as grouped bars.",
        )
    )
    append(
        _Candidate(
            ChartType.COMBO,
            0.88,
            f"The {count} measures can use a combo chart when one series needs stronger emphasis.",
        )
    )
    if not profile.has_negative_values:
        append(
            _Candidate(
                ChartType.STACKED_BAR,
                0.84,
                f"All {count} measures are non-negative, so stacked bars can compare totals "
                "and composition.",
            )
        )


def _add_part_to_whole_candidates(
    profile: DatasetProfile,
    add: CandidateAdder,
) -> None:
    if not profile.part_to_whole_pairs:
        return
    append = add
    pair = profile.part_to_whole_pairs[0]
    append(
        _Candidate(
            ChartType.DOUGHNUT,
            0.95,
            f"{pair.category_field} has {pair.category_count} positive parts measured by "
            f"{pair.value_field}, so a doughnut chart shows share of the whole.",
        )
    )
    append(
        _Candidate(
            ChartType.PIE,
            0.86,
            f"{pair.category_count} non-negative categories form a compact part-to-whole view.",
        )
    )
    if pair.category_count >= 5:
        append(
            _Candidate(
                ChartType.TREEMAP,
                0.8,
                f"{pair.category_count} positive categories can also be compared by area in "
                "a treemap.",
            )
        )


def _add_distribution_candidates(
    profile: DatasetProfile,
    add: CandidateAdder,
) -> None:
    if not profile.distribution_fields:
        return
    append = add
    field = profile.distribution_fields[0]
    score = 0.96 if not profile.categorical_columns else 0.76
    append(
        _Candidate(
            ChartType.HISTOGRAM,
            score,
            f"{field} has enough distinct numeric observations to show its distribution in "
            "a histogram.",
        )
    )
    append(
        _Candidate(
            ChartType.QUARTILE_BOX,
            score - 0.08,
            f"{field} has enough observations for quartiles, spread, and potential outliers.",
        )
    )
    if profile.row_count >= 20:
        append(
            _Candidate(
                ChartType.HISTOGRAM_BELL,
                score - 0.13,
                f"{field} has at least 20 observations, allowing a distribution with a "
                "reference curve.",
                ("A bell curve is descriptive only; verify normality before interpretation.",),
            )
        )


def _add_category_candidates(profile: DatasetProfile, add: CandidateAdder) -> None:
    if len(profile.numeric_columns) != 1:
        return
    candidates = [
        field
        for field in profile.categorical_columns
        if field not in profile.temporal_columns and profile.category_cardinality.get(field, 0) >= 2
    ]
    if not candidates:
        return
    append = add
    field = candidates[0]
    cardinality = profile.category_cardinality[field]
    if cardinality >= 8:
        append(
            _Candidate(
                ChartType.HORIZONTAL_BAR,
                0.92,
                f"{field} has {cardinality} categories, so horizontal bars leave room for "
                "labels and ranking.",
                (
                    ("Consider filtering or grouping categories before presentation.",)
                    if cardinality > 30
                    else ()
                ),
            )
        )
    else:
        append(
            _Candidate(
                ChartType.BAR,
                0.86,
                f"{field} has {cardinality} categories with one measure, so a bar chart is a "
                "clear comparison.",
            )
        )
    append(
        _Candidate(
            ChartType.LOLLIPOP,
            0.81,
            f"{field} supports a compact ranked comparison with a lollipop chart.",
        )
    )


def _profile_warnings(profile: DatasetProfile) -> tuple[str, ...]:
    warnings: list[str] = []
    if profile.sample_size < profile.row_count:
        warnings.append(
            f"Scores use a deterministic bounded sample of {profile.sample_size} of "
            f"{profile.row_count} rows."
        )
    if profile.missing_ratio >= 0.1:
        warnings.append(
            f"{profile.missing_ratio:.0%} of sampled cells are missing; verify gaps before "
            "publishing."
        )
    if 0 < profile.sample_size < 5:
        warnings.append("The dataset is small; avoid implying a stable trend or distribution.")
    return tuple(warnings)
