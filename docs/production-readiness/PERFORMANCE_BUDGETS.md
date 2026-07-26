# Performance Budgets

Status: approved for Phase 21.

| Boundary               |                          Budget | Evidence                           |
| ---------------------- | ------------------------------: | ---------------------------------- |
| Deterministic insights |      20,000 rows in ≤ 3 seconds | `scripts/validate_performance.py`  |
| Workbook preview       |          ≤ 50 rows × 30 columns | backend constants and schema tests |
| Workspace state body   |                          ≤ 1 MB | trusted Next.js proxy              |
| Activity response      |                    ≤ 100 events | repository/API bounds              |
| Provider prompt        |                      ≤ 24 facts | provider tests                     |
| Provider timeout/retry | 8 seconds, 2 retries by default | provider runtime                   |

Editor-heavy review routes use dynamic imports. Normalized datasets remain
Parquet, previews are bounded, export work remains queued, presentation
autosave is debounced, chart adapters avoid raw configuration persistence, and
immutable template previews return private cache validators.
