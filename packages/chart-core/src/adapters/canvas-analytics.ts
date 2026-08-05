import type { CanvasRenderContext, CanvasRenderer } from "./canvas-core";
import {
  compactNumber,
  drawEmptyState,
  drawHorizontalGrid,
  font,
  insetArea,
  mean,
  pick,
  quantile,
  rgba,
  roundRect,
  standardDeviation,
  truncate,
} from "./canvas-core";

/**
 * Pro analytics renderers ported from the audited prototype. Every ranking,
 * quantile, correlation and control limit is derived here from the authorized
 * dataset rows; none of them writes back to the shared specification.
 */

const pareto: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const items = payload.labels
    .map((label, index) => ({
      label: String(label),
      value: Math.max(0, payload.values[index] ?? 0),
    }))
    .filter((item) => item.value > 0)
    .sort((left, right) => right.value - left.value);
  if (!items.length) {
    drawEmptyState(context, "Pareto needs at least one positive value.");
    return;
  }

  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  let running = 0;
  const cumulative = items.map((item) => {
    running += item.value;
    return running / total;
  });
  const plot = insetArea(area, { bottom: 46, left: 52, right: 48, top: 26 });
  const maxValue = Math.max(...items.map((item) => item.value), 1);
  const slot = (plot.right - plot.left) / items.length;
  const barWidth = Math.min(58, slot * 0.62);
  const accent = pick(payload.palette, 3);

  drawHorizontalGrid(context, plot, 0, maxValue);
  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(700, 10);
  ctx.textAlign = "left";
  for (let index = 0; index <= 4; index += 1) {
    const y = plot.top + ((plot.bottom - plot.top) * index) / 4;
    ctx.fillText(`${100 - index * 25}%`, plot.right + 8, y + 3);
  }

  const eightyY = plot.bottom - 0.8 * (plot.bottom - plot.top);
  ctx.strokeStyle = rgba(accent, 0.7);
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(plot.left, eightyY);
  ctx.lineTo(plot.right, eightyY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = accent;
  ctx.font = font(900, 9);
  ctx.fillText("80%", plot.left + 2, eightyY - 4);

  items.forEach((item, index) => {
    const x = plot.left + slot * index + (slot - barWidth) / 2;
    const height = (item.value / maxValue) * (plot.bottom - plot.top);
    ctx.fillStyle = rgba(pick(payload.palette, index), 0.88);
    roundRect(ctx, x, plot.bottom - height, barWidth, height, 4, true, false);
    ctx.save();
    ctx.fillStyle = payload.mutedColor;
    ctx.font = font(800, 10);
    ctx.translate(plot.left + slot * (index + 0.5), plot.bottom + 8);
    if (items.length > 6) ctx.rotate(-Math.PI / 5);
    ctx.textAlign = items.length > 6 ? "right" : "center";
    ctx.fillText(truncate(item.label, 12), 0, 6);
    ctx.restore();
  });

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  cumulative.forEach((share, index) => {
    const x = plot.left + slot * (index + 0.5);
    const y = plot.bottom - share * (plot.bottom - plot.top);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  cumulative.forEach((share, index) => {
    const x = plot.left + slot * (index + 0.5);
    const y = plot.bottom - share * (plot.bottom - plot.top);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    if (payload.showLabels) {
      ctx.fillStyle = payload.textColor;
      ctx.font = font(900, 9);
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(share * 100)}%`, x, y - 8);
    }
  });
};

const bulletKpi: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const items = payload.labels
    .map((label, index) => ({
      actual: payload.matrix[index]?.[0] ?? 0,
      label: String(label),
      target: payload.matrix[index]?.[1] ?? null,
    }))
    .slice(0, 6);
  if (!items.length) {
    drawEmptyState(context, "Bullet KPI needs at least one row.");
    return;
  }

  const plot = insetArea(area, { bottom: 16, left: 96, right: 28, top: 16 });
  const scaleMax =
    Math.max(
      ...items.map((item) => Math.max(item.actual, item.target ?? 0)),
      1,
    ) * 1.15;
  const rowHeight = (plot.bottom - plot.top) / items.length;
  const barHeight = Math.min(26, rowHeight * 0.5);
  const scaleX = (value: number) =>
    plot.left + (value / scaleMax) * (plot.right - plot.left);

  items.forEach((item, index) => {
    const rowCenter = plot.top + rowHeight * index + rowHeight / 2;
    let previous = plot.left;
    [0.5, 0.8, 1].forEach((band, bandIndex) => {
      const bandX = scaleX(scaleMax * band);
      ctx.fillStyle = payload.dark
        ? `rgba(255,255,255,${0.06 + bandIndex * 0.05})`
        : `rgba(120,136,160,${0.1 + bandIndex * 0.07})`;
      ctx.fillRect(
        previous,
        rowCenter - barHeight / 2 - 4,
        bandX - previous,
        barHeight + 8,
      );
      previous = bandX;
    });

    const color = pick(payload.palette, index);
    ctx.fillStyle = color;
    roundRect(
      ctx,
      plot.left,
      rowCenter - barHeight / 2,
      scaleX(item.actual) - plot.left,
      barHeight,
      4,
      true,
      false,
    );

    if (item.target !== null) {
      ctx.strokeStyle = payload.dark ? "#FFFFFF" : "#26364D";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(scaleX(item.target), rowCenter - barHeight / 2 - 5);
      ctx.lineTo(scaleX(item.target), rowCenter + barHeight / 2 + 5);
      ctx.stroke();
    }

    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 12);
    ctx.textAlign = "right";
    ctx.fillText(truncate(item.label, 14), plot.left - 12, rowCenter + 4);
    ctx.font = font(800, 11);
    ctx.textAlign = "left";
    const meets = item.target === null || item.actual >= item.target;
    ctx.fillStyle = meets ? pick(payload.palette, 1) : pick(payload.palette, 3);
    ctx.fillText(
      compactNumber(item.actual) +
        (item.target !== null ? ` / ${compactNumber(item.target)}` : ""),
      scaleX(item.actual) + 8,
      rowCenter + 4,
    );
  });
};

const marimekko: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const columns = payload.labels
    .map((label, index) => ({
      label: String(label),
      parts: (payload.matrix[index] ?? []).map((value) =>
        Math.max(0, value ?? 0),
      ),
    }))
    .filter((column) => column.parts.some((value) => value > 0));
  if (!columns.length) {
    drawEmptyState(context, "Marimekko needs positive values.");
    return;
  }

  const grand =
    columns.reduce(
      (sum, column) => sum + column.parts.reduce((a, b) => a + b, 0),
      0,
    ) || 1;
  const plot = insetArea(area, { bottom: 40, left: 16, right: 16, top: 24 });
  const plotWidth = plot.right - plot.left;
  const plotHeight = plot.bottom - plot.top;
  const gap = 3;
  const seriesCount = Math.max(...columns.map((column) => column.parts.length));
  let x = plot.left;

  columns.forEach((column) => {
    const columnTotal = column.parts.reduce((a, b) => a + b, 0) || 1;
    const columnWidth =
      (columnTotal / grand) * (plotWidth - gap * (columns.length - 1));
    let y = plot.top;
    column.parts.forEach((value, seriesIndex) => {
      const segmentHeight = (value / columnTotal) * plotHeight;
      ctx.fillStyle = rgba(pick(payload.palette, seriesIndex), 0.9);
      ctx.fillRect(x, y, columnWidth, segmentHeight);
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, columnWidth, segmentHeight);
      if (columnWidth > 34 && segmentHeight > 16 && payload.showLabels) {
        ctx.fillStyle = "#FFFFFF";
        ctx.font = font(900, 10);
        ctx.textAlign = "center";
        ctx.fillText(
          `${Math.round((value / columnTotal) * 100)}%`,
          x + columnWidth / 2,
          y + segmentHeight / 2 + 3,
        );
      }
      y += segmentHeight;
    });

    ctx.fillStyle = payload.textColor;
    ctx.font = font(800, 11);
    ctx.textAlign = "center";
    ctx.fillText(
      truncate(column.label, 12),
      x + columnWidth / 2,
      plot.bottom + 16,
    );
    ctx.fillStyle = payload.mutedColor;
    ctx.font = font(700, 9);
    ctx.fillText(
      `${Math.round((columnTotal / grand) * 100)}% of total`,
      x + columnWidth / 2,
      plot.bottom + 28,
    );
    x += columnWidth + gap;
  });

  ctx.textAlign = "left";
  for (let index = 0; index < seriesCount; index += 1) {
    const legendX = plot.left + index * 96;
    ctx.fillStyle = pick(payload.palette, index);
    ctx.fillRect(legendX, area.top + 6, 10, 10);
    ctx.fillStyle = payload.mutedColor;
    ctx.font = font(800, 10);
    ctx.fillText(
      truncate(payload.seriesLabels[index] ?? `Series ${index + 1}`, 12),
      legendX + 14,
      area.top + 15,
    );
  }
};

const bumpChart: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const periods = Math.max(...payload.matrix.map((row) => row.length), 0);
  if (periods < 1 || !payload.labels.length) {
    drawEmptyState(context, "Bump ranking needs at least one period.");
    return;
  }

  const items = payload.labels.map((label, index) => ({
    label: String(label),
    values: Array.from(
      { length: periods },
      (_, period) => payload.matrix[index]?.[period] ?? 0,
    ),
  }));
  const ranks = items.map(() => new Array<number>(periods).fill(0));
  for (let period = 0; period < periods; period += 1) {
    items
      .map((item, index) => ({ index, value: item.values[period] ?? 0 }))
      .sort((left, right) => right.value - left.value)
      .forEach((entry, rank) => {
        const row = ranks[entry.index];
        if (row) row[period] = rank + 1;
      });
  }

  const plot = insetArea(area, { bottom: 34, left: 40, right: 96, top: 24 });
  const count = items.length;
  const rankY = (rank: number) =>
    plot.top + ((rank - 1) / Math.max(count - 1, 1)) * (plot.bottom - plot.top);
  const periodX = (period: number) =>
    plot.left +
    (periods === 1 ? 0 : (period / (periods - 1)) * (plot.right - plot.left));

  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(800, 10);
  ctx.textAlign = "center";
  for (let period = 0; period < periods; period += 1) {
    ctx.fillText(
      truncate(payload.seriesLabels[period] ?? `P${period + 1}`, 8),
      periodX(period),
      plot.bottom + 18,
    );
  }

  items.forEach((item, index) => {
    const color = pick(payload.palette, index);
    const row = ranks[index] ?? [];
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let period = 0; period < periods; period += 1) {
      const x = periodX(period);
      const y = rankY(row[period] ?? 1);
      if (period === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let period = 0; period < periods; period += 1) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(periodX(period), rankY(row[period] ?? 1), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = payload.dark ? "rgba(7,20,39,.7)" : "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = payload.textColor;
    ctx.font = font(800, 11);
    ctx.textAlign = "left";
    ctx.fillText(
      truncate(item.label, 14),
      periodX(periods - 1) + 10,
      rankY(row[periods - 1] ?? 1) + 4,
    );
  });
};

const controlChart: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const points = payload.labels
    .map((label, index) => ({
      label: String(label),
      value: payload.matrix[index]?.[0] ?? Number.NaN,
    }))
    .filter((point) => Number.isFinite(point.value));
  if (points.length < 2) {
    drawEmptyState(context, "A control chart needs at least two observations.");
    return;
  }

  const values = points.map((point) => point.value);
  const average = mean(values);
  const deviation = standardDeviation(values);
  const upper = average + 3 * deviation;
  const lower = average - 3 * deviation;
  const plot = insetArea(area, { bottom: 40, left: 52, right: 56, top: 26 });
  const low = Math.min(lower, ...values);
  const high = Math.max(upper, ...values);
  const padding = (high - low) * 0.08 || 1;
  const min = low - padding;
  const max = high + padding;
  const scaleY = (value: number) =>
    plot.bottom - ((value - min) / (max - min)) * (plot.bottom - plot.top);
  const scaleX = (index: number) =>
    plot.left +
    (points.length === 1
      ? 0
      : (index / (points.length - 1)) * (plot.right - plot.left));
  const accent = pick(payload.palette, 3);
  const line = pick(payload.palette, 1);

  const drawLimit = (
    value: number,
    label: string,
    color: string,
    dash: number[],
  ) => {
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plot.left, scaleY(value));
    ctx.lineTo(plot.right, scaleY(value));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = font(800, 10);
    ctx.textAlign = "left";
    ctx.fillText(
      `${label} ${compactNumber(value)}`,
      plot.right + 6,
      scaleY(value) + 3,
    );
  };

  drawLimit(upper, "UCL", rgba(accent, 0.85), [6, 4]);
  drawLimit(lower, "LCL", rgba(accent, 0.85), [6, 4]);
  drawLimit(
    average,
    "x̄",
    payload.dark ? "rgba(255,255,255,.55)" : "rgba(38,54,77,.6)",
    [3, 3],
  );

  ctx.strokeStyle = line;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  points.forEach((point, index) => {
    const x = scaleX(index);
    const y = scaleY(point.value);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  points.forEach((point, index) => {
    const out = point.value > upper || point.value < lower;
    ctx.fillStyle = out ? accent : line;
    ctx.beginPath();
    ctx.arc(scaleX(index), scaleY(point.value), out ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = payload.dark ? "rgba(7,20,39,.7)" : "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (out) {
      ctx.fillStyle = accent;
      ctx.font = font(900, 9);
      ctx.textAlign = "center";
      ctx.fillText("!", scaleX(index), scaleY(point.value) - 10);
    }
  });

  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(700, 9);
  ctx.textAlign = "center";
  const step = Math.max(1, Math.ceil(points.length / 8));
  points.forEach((point, index) => {
    if (index % step === 0) {
      ctx.fillText(truncate(point.label, 8), scaleX(index), plot.bottom + 16);
    }
  });
};

const correlation: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const points = payload.labels
    .map((label, index) => ({
      label: String(label),
      x: payload.matrix[index]?.[0] ?? Number.NaN,
      y: payload.matrix[index]?.[1] ?? Number.NaN,
    }))
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (points.length < 2) {
    drawEmptyState(context, "Correlation needs two numeric measures.");
    return;
  }

  const plot = insetArea(area, { bottom: 44, left: 56, right: 26, top: 26 });
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  if (xMin === xMax) {
    xMin -= 1;
    xMax += 1;
  }
  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }
  const xPad = (xMax - xMin) * 0.06;
  const yPad = (yMax - yMin) * 0.08;
  xMin -= xPad;
  xMax += xPad;
  yMin -= yPad;
  yMax += yPad;
  const scaleX = (value: number) =>
    plot.left + ((value - xMin) / (xMax - xMin)) * (plot.right - plot.left);
  const scaleY = (value: number) =>
    plot.bottom - ((value - yMin) / (yMax - yMin)) * (plot.bottom - plot.top);

  drawHorizontalGrid(context, plot, yMin, yMax);
  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(700, 10);
  ctx.textAlign = "center";
  for (let index = 0; index <= 4; index += 1) {
    const x = plot.left + ((plot.right - plot.left) * index) / 4;
    ctx.fillText(
      compactNumber(xMin + ((xMax - xMin) * index) / 4),
      x,
      plot.bottom + 16,
    );
  }

  ctx.fillStyle = payload.textColor;
  ctx.font = font(800, 11);
  ctx.fillText(
    payload.seriesLabels[0] ?? "X",
    (plot.left + plot.right) / 2,
    area.bottom - 4,
  );
  ctx.save();
  ctx.translate(area.left + 14, (plot.top + plot.bottom) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(payload.seriesLabels[1] ?? "Y", 0, 0);
  ctx.restore();

  const meanX = mean(xs);
  const meanY = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  points.forEach((point) => {
    sxy += (point.x - meanX) * (point.y - meanY);
    sxx += (point.x - meanX) ** 2;
    syy += (point.y - meanY) ** 2;
  });
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const slope = sxx ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;

  ctx.strokeStyle = rgba(pick(payload.palette, 3), 0.85);
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(scaleX(xMin), scaleY(slope * xMin + intercept));
  ctx.lineTo(scaleX(xMax), scaleY(slope * xMax + intercept));
  ctx.stroke();
  ctx.setLineDash([]);

  points.forEach((point, index) => {
    ctx.fillStyle = rgba(pick(payload.palette, index), 0.82);
    ctx.strokeStyle = payload.dark
      ? "rgba(7,20,39,.7)"
      : "rgba(255,255,255,.92)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(scaleX(point.x), scaleY(point.y), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const magnitude = Math.abs(r);
  const strength =
    magnitude >= 0.8
      ? "Very strong"
      : magnitude >= 0.6
        ? "Strong"
        : magnitude >= 0.4
          ? "Moderate"
          : magnitude >= 0.2
            ? "Weak"
            : "Negligible";
  const direction = r > 0.05 ? "positive" : r < -0.05 ? "negative" : "no";
  const badge = `r = ${r.toFixed(2)}  ·  ${strength} ${direction} link`;
  ctx.font = font(900, 12);
  const badgeWidth = ctx.measureText(badge).width + 22;
  ctx.fillStyle = payload.dark ? "rgba(7,20,39,.82)" : "rgba(255,255,255,.92)";
  ctx.strokeStyle = rgba(pick(payload.palette, 1), 0.5);
  ctx.lineWidth = 1.5;
  roundRect(
    ctx,
    plot.right - badgeWidth,
    plot.top + 4,
    badgeWidth,
    26,
    13,
    true,
    true,
  );
  ctx.fillStyle = r >= 0 ? pick(payload.palette, 1) : pick(payload.palette, 3);
  ctx.textAlign = "center";
  ctx.fillText(badge, plot.right - badgeWidth / 2, plot.top + 21);
};

const quartileBox: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const groups = payload.labels
    .map((label, index) => ({
      label: String(label),
      values: (payload.matrix[index] ?? []).filter((value) =>
        Number.isFinite(value),
      ),
    }))
    .filter((group) => group.values.length >= 2)
    .slice(0, 12);
  if (!groups.length) {
    drawEmptyState(
      context,
      "A box plot needs two or more observations per group.",
    );
    return;
  }

  const stats = groups.map((group) => ({
    label: group.label,
    max: Math.max(...group.values),
    median: quantile(group.values, 0.5),
    min: Math.min(...group.values),
    q1: quantile(group.values, 0.25),
    q3: quantile(group.values, 0.75),
  }));
  const plot = insetArea(area, { bottom: 40, left: 52, right: 24, top: 24 });
  let min = Math.min(...stats.map((entry) => entry.min));
  let max = Math.max(...stats.map((entry) => entry.max));
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const range = max - min;
  min -= range * 0.08;
  max += range * 0.08;
  const scaleY = (value: number) =>
    plot.bottom - ((value - min) / (max - min)) * (plot.bottom - plot.top);

  drawHorizontalGrid(context, plot, min, max);

  const slot = (plot.right - plot.left) / stats.length;
  const boxWidth = Math.min(64, slot * 0.5);
  stats.forEach((entry, index) => {
    const center = plot.left + slot * (index + 0.5);
    const color = pick(payload.palette, index);

    ctx.strokeStyle = payload.dark
      ? "rgba(255,255,255,.55)"
      : "rgba(38,54,77,.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(center, scaleY(entry.max));
    ctx.lineTo(center, scaleY(entry.q3));
    ctx.moveTo(center, scaleY(entry.q1));
    ctx.lineTo(center, scaleY(entry.min));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(center - boxWidth * 0.3, scaleY(entry.max));
    ctx.lineTo(center + boxWidth * 0.3, scaleY(entry.max));
    ctx.moveTo(center - boxWidth * 0.3, scaleY(entry.min));
    ctx.lineTo(center + boxWidth * 0.3, scaleY(entry.min));
    ctx.stroke();

    ctx.fillStyle = rgba(color, 0.34);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const boxTop = scaleY(entry.q3);
    const boxBottom = scaleY(entry.q1);
    roundRect(
      ctx,
      center - boxWidth / 2,
      boxTop,
      boxWidth,
      boxBottom - boxTop,
      6,
      true,
      true,
    );

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(center - boxWidth / 2, scaleY(entry.median));
    ctx.lineTo(center + boxWidth / 2, scaleY(entry.median));
    ctx.stroke();

    if (payload.showLabels) {
      ctx.fillStyle = payload.textColor;
      ctx.font = font(900, 10);
      ctx.textAlign = "left";
      ctx.fillText(
        compactNumber(entry.median),
        center + boxWidth / 2 + 4,
        scaleY(entry.median) + 3,
      );
    }
    ctx.fillStyle = payload.mutedColor;
    ctx.font = font(800, 11);
    ctx.textAlign = "center";
    ctx.fillText(truncate(entry.label, 12), center, area.bottom - 6);
  });
};

export const ANALYTICS_RENDERERS: Record<string, CanvasRenderer> = {
  bulletKpi,
  bumpChart,
  controlChart,
  correlation,
  marimekko,
  pareto,
  quartileBox,
};

export type { CanvasRenderContext };
