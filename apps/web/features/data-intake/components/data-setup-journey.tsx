"use client";

import Link from "next/link";
import { type ChangeEvent, useMemo, useState } from "react";

import { inspectBrowserFile } from "@/features/data-intake/services/browser-upload";
import {
  prepareDatasetVersion,
  type PreparedDatasetVersion,
} from "@/features/data-intake/services/dataset-version";
import {
  createDefaultMapping,
  getSourceOptions,
  mappingStorageKey,
  resolveRegion,
} from "@/features/data-intake/selection";
import { DATA_TEMPLATES } from "@/features/data-intake/template-catalog";
import type {
  ColumnMapping,
  SheetInspection,
  UploadStage,
  WorkbookInspection,
} from "@/features/data-intake/types";

import styles from "./data-setup-journey.module.css";

interface DataSetupJourneyProps {
  project: {
    id: string;
    name: string;
  };
}

type SourceMode = "paste" | "template" | "upload";
type JourneyStep =
  | "source"
  | "input"
  | "workbook"
  | "mapping"
  | "profile"
  | "cleansing"
  | "complete";

const stageCopy: Record<UploadStage, string> = {
  grant: "Requesting a secure upload",
  hashing: "Hashing the original in your browser",
  inspecting: "Inspecting workbook structure",
  uploading: "Storing the immutable original",
};

const PASTE_PREVIEW_ROWS = 20;
const PASTE_PREVIEW_COLUMNS = 12;

export function DataSetupJourney({ project }: DataSetupJourneyProps) {
  const [step, setStep] = useState<JourneyStep>("source");
  const [sourceMode, setSourceMode] = useState<SourceMode | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadStage, setUploadStage] = useState<UploadStage | null>(null);
  const [inspection, setInspection] = useState<WorkbookInspection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [mappings, setMappings] = useState<Record<string, ColumnMapping>>({});
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [preparedVersion, setPreparedVersion] =
    useState<PreparedDatasetVersion | null>(null);

  const selectedSheet = inspection?.sheets.find(
    (sheet) => sheet.name === selectedSheetName,
  );
  const sourceOptions = useMemo(
    () =>
      inspection && selectedSheet
        ? getSourceOptions(inspection, selectedSheet)
        : [],
    [inspection, selectedSheet],
  );
  const selectedSource =
    sourceOptions.find((option) => option.id === selectedSourceId) ??
    sourceOptions[0];
  const selectedRegion = selectedSheet
    ? resolveRegion(selectedSheet, selectedSource)
    : null;
  const mappingKey = mappingStorageKey(selectedSheet, selectedSource);
  const mapping = mappings[mappingKey] ?? createDefaultMapping(selectedRegion);
  const busy = uploadStage !== null || preparing;
  const pastePreview = useMemo(
    () => createPastedTablePreview(pasteText),
    [pasteText],
  );

  function chooseSource(mode: SourceMode) {
    setSourceMode(mode);
    setStep("input");
    setError(null);
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0] ?? null;
    setFile(nextFile);
    setInspection(null);
    setError(null);
  }

  async function inspectSource(sourceFile: File) {
    setError(null);
    setInspection(null);
    try {
      const result = await inspectBrowserFile(
        project.id,
        sourceFile,
        setUploadStage,
      );
      const firstSheet =
        result.sheets.find((sheet) => sheet.visible) ?? result.sheets[0];
      const firstOption = firstSheet
        ? getSourceOptions(result, firstSheet)[0]
        : undefined;
      setInspection(result);
      setSelectedSheetName(firstSheet?.name ?? "");
      setSelectedSourceId(firstOption?.id ?? "");
      setReviewConfirmed(false);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The data source could not be inspected.",
      );
    } finally {
      setUploadStage(null);
    }
  }

  function inspectPaste() {
    if (!pasteText.trim()) {
      setError("Paste a table with a header row and at least one data row.");
      return;
    }
    const pastedFile = new File([pasteText], "pasted-data.csv", {
      type: "text/csv",
    });
    setFile(pastedFile);
    void inspectSource(pastedFile);
  }

  function reviewInspection() {
    if (!inspection?.sheets.length) {
      setError("The workbook did not contain a reviewable sheet.");
      return;
    }
    setError(null);
    setStep("workbook");
  }

  function changeSheet(sheetName: string) {
    const sheet = inspection?.sheets.find(
      (candidate) => candidate.name === sheetName,
    );
    const nextOption =
      inspection && sheet ? getSourceOptions(inspection, sheet)[0] : undefined;
    setSelectedSheetName(sheetName);
    setSelectedSourceId(nextOption?.id ?? "");
  }

  function updateMapping(next: Partial<ColumnMapping>) {
    setMappings((current) => ({
      ...current,
      [mappingKey]: { ...mapping, ...next },
    }));
  }

  function continueToMapping() {
    if (!selectedRegion) {
      setError("Choose a detected table or range with previewable columns.");
      return;
    }
    setError(null);
    setStep("mapping");
  }

  function continueToProfile() {
    if (mapping.categoryColumn === null || mapping.valueColumns.length === 0) {
      setError("Choose one category column and at least one value column.");
      return;
    }
    setError(null);
    setStep("profile");
  }

  async function prepareReviewedDataset() {
    if (
      !inspection ||
      !selectedSheet ||
      !selectedSource ||
      !selectedRegion ||
      mapping.categoryColumn === null ||
      mapping.valueColumns.length === 0
    ) {
      setError("Review the source and column mapping before continuing.");
      return;
    }
    setError(null);
    setPreparing(true);
    try {
      const version = await prepareDatasetVersion(project.id, {
        headerRow: selectedRegion.headerRow,
        mapping: {
          categoryColumn: mapping.categoryColumn,
          seriesColumn: mapping.seriesColumn,
          valueColumns: mapping.valueColumns,
        },
        sourceRange: selectedSource.range,
        sourceSheet: selectedSheet.name,
        uploadId: inspection.uploadId,
      });
      setPreparedVersion(version);
      setStep("complete");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The reviewed dataset could not be prepared.",
      );
    } finally {
      setPreparing(false);
    }
  }

  const warnings = [
    ...(inspection?.warnings ?? []),
    ...(selectedSheet?.warnings ?? []),
  ];

  return (
    <section className={styles.journey} aria-label="Data Setup">
      <JourneyProgress step={step} />

      {step === "source" && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Choose a source"
            title="How would you like to bring in data?"
          >
            Data Setup keeps structure and meaning separate from visual design.
            You can change your selection before anything is approved.
          </ScreenIntro>
          <div className={styles.sourceGrid}>
            <SourceCard
              action="Paste a table"
              description="Paste rows directly from Excel, Google Sheets, or a CSV source."
              icon="⌘"
              onClick={() => chooseSource("paste")}
              title="Copy and Paste"
            />
            <SourceCard
              action="Choose a file"
              description="Securely inspect .xlsx, .xls, or .csv files up to 20 MB."
              icon="↥"
              onClick={() => chooseSource("upload")}
              title="Upload Excel or CSV"
            />
            <SourceCard
              action="Browse templates"
              description="Start with a correctly shaped example for a common data story."
              icon="↓"
              onClick={() => chooseSource("template")}
              title="Download Data Template"
            />
          </div>
        </div>
      )}

      {step === "input" && sourceMode === "upload" && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Secure upload"
            title="Keep the original. Inspect the structure."
          >
            Your source is hashed before upload, stored once, and inspected
            without executing formulas.
          </ScreenIntro>
          <label className={styles.dropzone}>
            <span>Excel or CSV file</span>
            <strong>{file?.name ?? "Choose .xlsx, .xls, or .csv"}</strong>
            <small>Maximum 20 MB · macro-enabled files are rejected</small>
            <input
              accept=".xlsx,.xls,.csv"
              aria-label="Excel or CSV file"
              disabled={busy}
              onChange={selectFile}
              type="file"
            />
          </label>
          <InputActions
            busy={busy}
            canInspect={Boolean(file)}
            inspection={inspection}
            onBack={() => setStep("source")}
            onInspect={() => file && void inspectSource(file)}
            onReview={reviewInspection}
            reviewLabel={
              inspection?.fileType === "csv" ? "Review data" : "Review Excel"
            }
            stage={uploadStage}
          />
          <JourneyMessage error={error} inspection={inspection} />
        </div>
      )}

      {step === "input" && sourceMode === "paste" && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Copy and Paste"
            title="Paste the table exactly as it appears."
          >
            The text is sent unchanged to the server inspector. Charto does not
            coerce blanks, dates, or invalid numbers in your browser.
          </ScreenIntro>
          <section
            aria-label="Spreadsheet paste workspace"
            className={styles.pasteWorkspace}
          >
            <header className={styles.pasteToolbar}>
              <div className={styles.sheetMark} aria-hidden="true">
                X
              </div>
              <div>
                <strong>Untitled data table</strong>
                <span>Live spreadsheet preview</span>
              </div>
              <span
                aria-live="polite"
                className={styles.sheetStatus}
                role="status"
              >
                {pastePreview.sourceRowCount
                  ? `${pastePreview.sourceRowCount} rows × ${pastePreview.sourceColumnCount} columns`
                  : "Ready for pasted data"}
              </span>
            </header>
            <label className={styles.pasteInputBar}>
              <span>Paste from Excel, Sheets, or CSV</span>
              <textarea
                aria-label="Pasted table"
                disabled={busy}
                onChange={(event) => setPasteText(event.target.value)}
                placeholder={
                  "Click here, then paste your copied cells\nRegion\tRevenue\tTarget\nNorth\t120000\t100000"
                }
                rows={5}
                spellCheck={false}
                value={pasteText}
              />
            </label>
            <div className={styles.pasteGridWrap}>
              <table
                aria-label="Pasted data spreadsheet preview"
                className={styles.pasteGrid}
              >
                <caption>
                  Visual spreadsheet preview. The original pasted text remains
                  unchanged for secure server inspection.
                </caption>
                <thead>
                  <tr>
                    <th aria-label="Row numbers" className={styles.gridCorner}>
                      <span aria-hidden="true">▦</span>
                    </th>
                    {Array.from(
                      { length: pastePreview.displayColumnCount },
                      (_, columnIndex) => (
                        <th key={columnIndex} scope="col">
                          {spreadsheetColumnName(columnIndex)}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {pastePreview.displayRows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      <th scope="row">{rowIndex + 1}</th>
                      {row.map((cell, columnIndex) => (
                        <td
                          className={
                            pastePreview.sourceRowCount && rowIndex === 0
                              ? styles.detectedHeader
                              : undefined
                          }
                          key={columnIndex}
                          title={cell || undefined}
                        >
                          {cell || (
                            <span className={styles.emptyCell}>
                              {pastePreview.sourceRowCount ? "—" : ""}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!pastePreview.sourceRowCount && (
                <div className={styles.emptySheetPrompt}>
                  <span aria-hidden="true">⌘V</span>
                  <strong>Paste your copied cells above</strong>
                  <small>Rows and columns will appear here immediately.</small>
                </div>
              )}
            </div>
            <footer className={styles.pasteFooter}>
              <span>
                Sheet 1
                <i aria-hidden="true" />
              </span>
              <small>
                Include one header row and at least one data row. Your original
                text is uploaded unchanged.
              </small>
            </footer>
          </section>
          <InputActions
            busy={busy}
            canInspect
            inspection={inspection}
            onBack={() => setStep("source")}
            onInspect={inspectPaste}
            onReview={reviewInspection}
            reviewLabel="Review data"
            stage={uploadStage}
          />
          <JourneyMessage error={error} inspection={inspection} />
        </div>
      )}

      {step === "input" && sourceMode === "template" && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Data templates"
            title="Start with a clean, familiar shape."
          >
            Download a CSV example, replace the sample rows, then return here to
            upload it. Templates contain data fields only.
          </ScreenIntro>
          <div className={styles.templateGrid}>
            {DATA_TEMPLATES.map((template) => (
              <article key={template.file}>
                <div>
                  <strong>{template.name}</strong>
                  <p>{template.description}</p>
                </div>
                <a download href={`/data-templates/${template.file}`}>
                  Download CSV
                </a>
              </article>
            ))}
          </div>
          <div className={styles.navigation}>
            <button
              className={styles.secondaryButton}
              onClick={() => setStep("source")}
              type="button"
            >
              ← Back
            </button>
            <button
              className={styles.primaryButton}
              onClick={() => chooseSource("upload")}
              type="button"
            >
              Upload completed template →
            </button>
          </div>
        </div>
      )}

      {step === "workbook" && inspection && selectedSheet && (
        <div className={styles.screen}>
          <ScreenIntro eyebrow="Review Excel" title="Choose the data you mean.">
            Review workbook structure before mapping columns. Hidden sheets and
            bounded preview limits remain visible.
          </ScreenIntro>
          <div className={styles.reviewLayout}>
            <aside className={styles.workbookPanel}>
              <label>
                <span>Workbook sheet</span>
                <select
                  aria-label="Workbook sheet"
                  onChange={(event) => changeSheet(event.target.value)}
                  value={selectedSheetName}
                >
                  {inspection.sheets.map((sheet) => (
                    <option key={sheet.name} value={sheet.name}>
                      {sheet.name}
                      {sheet.visible ? "" : ` · ${sheet.visibility}`}
                    </option>
                  ))}
                </select>
              </label>
              <dl className={styles.sheetFacts}>
                <div>
                  <dt>Visibility</dt>
                  <dd>{selectedSheet.visibility}</dd>
                </div>
                <div>
                  <dt>Tables</dt>
                  <dd>{selectedSheet.tables.length}</dd>
                </div>
                <div>
                  <dt>Ranges</dt>
                  <dd>{selectedSheet.regions.length}</dd>
                </div>
                <div>
                  <dt>Merged cells</dt>
                  <dd>{selectedSheet.mergedCells.length}</dd>
                </div>
              </dl>
              <label>
                <span>Table or range</span>
                <select
                  aria-label="Table or range"
                  onChange={(event) => setSelectedSourceId(event.target.value)}
                  value={selectedSource?.id ?? ""}
                >
                  {sourceOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {selectedSource && (
                <small className={styles.rangeNote}>
                  Selected {selectedSource.kind}: {selectedSource.range}
                </small>
              )}
            </aside>
            <PreviewTable region={selectedRegion} sheet={selectedSheet} />
          </div>
          <JourneyMessage error={error} />
          <div className={styles.navigation}>
            <button
              className={styles.secondaryButton}
              onClick={() => setStep("input")}
              type="button"
            >
              ← Back to source
            </button>
            <button
              className={styles.primaryButton}
              onClick={continueToMapping}
              type="button"
            >
              Continue to column mapping →
            </button>
          </div>
        </div>
      )}

      {step === "mapping" && selectedRegion && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Column mapping"
            title="Describe the role of each column."
          >
            Mapping controls meaning only. It does not change source values or
            introduce chart styling.
          </ScreenIntro>
          <div className={styles.mappingGrid}>
            <fieldset>
              <legend>Category or label</legend>
              <p>Choose the field that identifies each row or group.</p>
              <select
                aria-label="Category column"
                onChange={(event) => {
                  const next = Number(event.target.value);
                  updateMapping({
                    categoryColumn: next,
                    seriesColumn:
                      mapping.seriesColumn === next
                        ? null
                        : mapping.seriesColumn,
                    valueColumns: mapping.valueColumns.filter(
                      (column) => column !== next,
                    ),
                  });
                }}
                value={mapping.categoryColumn ?? ""}
              >
                <option disabled value="">
                  Choose a category
                </option>
                {selectedRegion.columns.map((column) => (
                  <option key={column.index} value={column.index}>
                    {column.name} · {column.inferredType}
                  </option>
                ))}
              </select>
            </fieldset>

            <fieldset>
              <legend>Value columns</legend>
              <p>Select one or more measures to retain.</p>
              <div className={styles.columnChecklist}>
                {selectedRegion.columns.map((column) => (
                  <label key={column.index}>
                    <input
                      aria-label={`${column.name} ${column.inferredType}${
                        column.nullable ? " · blanks detected" : ""
                      }`}
                      checked={mapping.valueColumns.includes(column.index)}
                      disabled={mapping.categoryColumn === column.index}
                      onChange={(event) =>
                        updateMapping({
                          valueColumns: event.target.checked
                            ? [...mapping.valueColumns, column.index]
                            : mapping.valueColumns.filter(
                                (value) => value !== column.index,
                              ),
                        })
                      }
                      type="checkbox"
                    />
                    <span>
                      <strong>{column.name}</strong>
                      <small>
                        {column.inferredType}
                        {column.nullable ? " · blanks detected" : ""}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Optional series</legend>
              <p>Choose a second categorical breakdown only when needed.</p>
              <select
                aria-label="Series column"
                onChange={(event) =>
                  updateMapping({
                    seriesColumn: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
                value={mapping.seriesColumn ?? ""}
              >
                <option value="">No series column</option>
                {selectedRegion.columns
                  .filter(
                    (column) =>
                      column.index !== mapping.categoryColumn &&
                      !mapping.valueColumns.includes(column.index),
                  )
                  .map((column) => (
                    <option key={column.index} value={column.index}>
                      {column.name} · {column.inferredType}
                    </option>
                  ))}
              </select>
            </fieldset>
          </div>
          <JourneyMessage error={error} />
          <div className={styles.navigation}>
            <button
              className={styles.secondaryButton}
              onClick={() => setStep("workbook")}
              type="button"
            >
              ← Back to workbook
            </button>
            <button
              className={styles.primaryButton}
              onClick={continueToProfile}
              type="button"
            >
              Review profile →
            </button>
          </div>
        </div>
      )}

      {step === "profile" && selectedRegion && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Profile summary"
            title="See what Charto detected."
          >
            This profile describes the bounded server sample. It does not alter
            the immutable original.
          </ScreenIntro>
          <div className={styles.profileStats}>
            <ProfileStat
              label="Rows in range"
              value={selectedRegion.rowCount}
            />
            <ProfileStat label="Columns" value={selectedRegion.columnCount} />
            <ProfileStat
              label="Header row"
              value={selectedRegion.headerRow ?? "Not inferred"}
            />
            <ProfileStat
              label="Mapped values"
              value={mapping.valueColumns.length}
            />
          </div>
          <div className={styles.profileTableWrap}>
            <table className={styles.profileTable}>
              <caption>Detected column profile</caption>
              <thead>
                <tr>
                  <th scope="col">Column</th>
                  <th scope="col">Type</th>
                  <th scope="col">Nullable</th>
                  <th scope="col">Sample values</th>
                </tr>
              </thead>
              <tbody>
                {selectedRegion.columns.map((column) => (
                  <tr key={column.index}>
                    <th scope="row">{column.name}</th>
                    <td>{column.inferredType}</td>
                    <td>{column.nullable ? "Yes" : "No"}</td>
                    <td>
                      {column.sampleValues
                        .map((value) => formatCell(value))
                        .join(", ") || "No nonblank sample"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.navigation}>
            <button
              className={styles.secondaryButton}
              onClick={() => setStep("mapping")}
              type="button"
            >
              ← Back to mapping
            </button>
            <button
              className={styles.primaryButton}
              onClick={() => setStep("cleansing")}
              type="button"
            >
              Continue to cleansing review →
            </button>
          </div>
        </div>
      )}

      {step === "cleansing" && (
        <div className={styles.screen}>
          <ScreenIntro
            eyebrow="Cleansing review"
            title="Keep the source values. Create a chart-ready version."
          >
            Charto records deterministic findings but applies no correction
            unless you explicitly approve it. Continuing here keeps every source
            value and creates an immutable normalized version.
          </ScreenIntro>
          <div className={styles.cleaningGrid}>
            <article className={styles.cleaningStatus}>
              <span aria-hidden="true">✓</span>
              <div>
                <strong>Immutable original preserved</strong>
                <p>
                  The selected sheet, range, and mapping point back to the
                  original upload.
                </p>
              </div>
            </article>
            <article className={styles.cleaningStatus}>
              <span aria-hidden="true">0</span>
              <div>
                <strong>No transformations applied</strong>
                <p>
                  Every actionable finding is recorded as rejected for this
                  version, so the normalization is auditable without silently
                  changing your data.
                </p>
              </div>
            </article>
          </div>
          {warnings.length > 0 ? (
            <div className={styles.warningPanel}>
              <strong>Inspection notices</strong>
              <ul>
                {warnings.map((warning) => (
                  <li key={warning}>{friendlyWarning(warning)}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className={styles.noWarnings}>
              No structural inspection warnings were returned.
            </p>
          )}
          <label className={styles.reviewConfirmation}>
            <input
              checked={reviewConfirmed}
              onChange={(event) => setReviewConfirmed(event.target.checked)}
              type="checkbox"
            />
            <span>
              I reviewed the selected source, column mapping, and detected
              profile.
            </span>
          </label>
          <JourneyMessage error={error} />
          <div className={styles.navigation}>
            <button
              className={styles.secondaryButton}
              onClick={() => setStep("profile")}
              type="button"
            >
              ← Back to profile
            </button>
            <button
              className={styles.primaryButton}
              disabled={!reviewConfirmed || preparing}
              onClick={() => void prepareReviewedDataset()}
              type="button"
            >
              {preparing
                ? "Preparing chart-ready data…"
                : "Create chart-ready dataset"}
            </button>
          </div>
        </div>
      )}

      {step === "complete" && preparedVersion && (
        <div className={`${styles.screen} ${styles.completeScreen}`}>
          <span aria-hidden="true" className={styles.completeMark}>
            ✓
          </span>
          <span className="charto-eyebrow">Dataset version ready</span>
          <h2>Your charts are ready to open.</h2>
          <p>
            Charto preserved the original upload, kept your source values, and
            created the normalized version used by recommendations and the
            designer.
          </p>
          <dl>
            <div>
              <dt>Project</dt>
              <dd>{project.name}</dd>
            </div>
            <div>
              <dt>Source</dt>
              <dd>{file?.name ?? "Pasted data"}</dd>
            </div>
            <div>
              <dt>Sheet</dt>
              <dd>{selectedSheet?.name ?? "CSV"}</dd>
            </div>
            <div>
              <dt>Range</dt>
              <dd>{selectedSource?.range ?? selectedRegion?.range}</dd>
            </div>
            <div>
              <dt>Rows</dt>
              <dd>{preparedVersion.rowCount}</dd>
            </div>
            <div>
              <dt>Review findings kept unchanged</dt>
              <dd>{preparedVersion.keptSourceValueCount}</dd>
            </div>
          </dl>
          <div className={styles.navigation}>
            <button
              className={styles.secondaryButton}
              onClick={() => setStep("cleansing")}
              type="button"
            >
              ← Review again
            </button>
            <Link
              className={styles.primaryLink}
              href={`/projects/${project.id}/charts?datasetVersion=${preparedVersion.datasetVersionId}`}
            >
              Open recommended charts →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

function JourneyProgress({ step }: { step: JourneyStep }) {
  const active =
    step === "source" || step === "input"
      ? 1
      : step === "workbook"
        ? 2
        : step === "mapping"
          ? 3
          : 4;
  return (
    <ol className={styles.progress} aria-label="Data Setup progress">
      {["Source", "Review", "Map", "Confirm"].map((label, index) => (
        <li
          aria-current={active === index + 1 ? "step" : undefined}
          className={active >= index + 1 ? styles.progressActive : undefined}
          key={label}
        >
          <span>{index + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

function ScreenIntro({
  children,
  eyebrow,
  title,
}: {
  children: React.ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <header className={styles.screenIntro}>
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      <p>{children}</p>
    </header>
  );
}

function SourceCard({
  action,
  description,
  icon,
  onClick,
  title,
}: {
  action: string;
  description: string;
  icon: string;
  onClick: () => void;
  title: string;
}) {
  return (
    <article className={styles.sourceCard}>
      <span aria-hidden="true" className={styles.sourceIcon}>
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      <button onClick={onClick} type="button">
        {action} <span aria-hidden="true">→</span>
      </button>
    </article>
  );
}

function InputActions({
  busy,
  canInspect,
  inspection,
  onBack,
  onInspect,
  onReview,
  reviewLabel,
  stage,
}: {
  busy: boolean;
  canInspect: boolean;
  inspection: WorkbookInspection | null;
  onBack: () => void;
  onInspect: () => void;
  onReview: () => void;
  reviewLabel: string;
  stage: UploadStage | null;
}) {
  return (
    <div className={styles.navigation}>
      <button
        className={styles.secondaryButton}
        disabled={busy}
        onClick={onBack}
        type="button"
      >
        ← Back
      </button>
      {inspection ? (
        <button
          className={styles.primaryButton}
          onClick={onReview}
          type="button"
        >
          {reviewLabel} →
        </button>
      ) : (
        <button
          className={styles.primaryButton}
          disabled={busy || !canInspect}
          onClick={onInspect}
          type="button"
        >
          {stage ? stageCopy[stage] : "Securely inspect data"}
        </button>
      )}
    </div>
  );
}

function JourneyMessage({
  error,
  inspection,
}: {
  error: string | null;
  inspection?: WorkbookInspection | null;
}) {
  if (error) {
    return (
      <p className={styles.errorMessage} role="alert">
        {error}
      </p>
    );
  }
  if (inspection) {
    return (
      <p className={styles.successMessage} role="status">
        Secure inspection complete: {inspection.sheets.length} sheet
        {inspection.sheets.length === 1 ? "" : "s"} detected.
      </p>
    );
  }
  return null;
}

function PreviewTable({
  region,
  sheet,
}: {
  region: ReturnType<typeof resolveRegion>;
  sheet: SheetInspection;
}) {
  if (!region) {
    return (
      <div className={styles.emptyPreview} role="status">
        <strong>No previewable range</strong>
        <p>Choose another sheet with a detected data region.</p>
      </div>
    );
  }
  return (
    <div className={styles.previewPanel}>
      <div className={styles.previewHeader}>
        <div>
          <span>{sheet.name}</span>
          <strong>{region.range}</strong>
        </div>
        <small>
          {region.rowCount} rows · {region.columnCount} columns
        </small>
      </div>
      <div className={styles.previewTableWrap}>
        <table className={styles.previewTable}>
          <caption>Bounded server preview for {region.range}</caption>
          <tbody>
            {region.preview.rows.map((row, rowIndex) => (
              <tr key={`${region.range}-${rowIndex}`}>
                {row.map((value, columnIndex) =>
                  rowIndex === 0 ? (
                    <th key={columnIndex} scope="col">
                      {formatCell(value)}
                    </th>
                  ) : (
                    <td key={columnIndex}>{formatCell(value)}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(region.preview.truncatedRows || region.preview.truncatedColumns) && (
        <p className={styles.previewLimit}>
          Preview bounded to {region.preview.rows.length} rows and up to{" "}
          {region.preview.rows[0]?.length ?? 0} columns.
        </p>
      )}
    </div>
  );
}

function ProfileStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function formatCell(value: boolean | number | string | null): string {
  if (value === null || value === "") return "—";
  if (typeof value === "boolean") return value ? "True" : "False";
  return String(value);
}

interface PastedTablePreview {
  displayColumnCount: number;
  displayRows: string[][];
  sourceColumnCount: number;
  sourceRowCount: number;
}

function createPastedTablePreview(value: string): PastedTablePreview {
  const normalized = value.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
  const sourceLines = normalized
    ? normalized.split("\n").filter((line, index, lines) => {
        return line.length > 0 || index < lines.length - 1;
      })
    : [];
  const delimiter = sourceLines.some((line) => line.includes("\t"))
    ? "\t"
    : sourceLines.some((line) => line.includes(","))
      ? ","
      : null;
  const sourceRows = sourceLines.map((line) =>
    delimiter ? line.split(delimiter) : [line],
  );
  const sourceColumnCount = Math.max(0, ...sourceRows.map((row) => row.length));
  const displayColumnCount = sourceRows.length
    ? Math.min(Math.max(sourceColumnCount, 1), PASTE_PREVIEW_COLUMNS)
    : 6;
  const visibleRows = sourceRows.length
    ? sourceRows.slice(0, PASTE_PREVIEW_ROWS)
    : Array.from({ length: 7 }, () => []);
  const displayRows = visibleRows.map((row) =>
    Array.from({ length: displayColumnCount }, (_, index) =>
      (row[index] ?? "").trim(),
    ),
  );

  return {
    displayColumnCount,
    displayRows,
    sourceColumnCount,
    sourceRowCount: sourceRows.length,
  };
}

function spreadsheetColumnName(index: number): string {
  return String.fromCharCode(65 + index);
}

function friendlyWarning(value: string): string {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^\w/, (letter) => letter.toUpperCase());
}
