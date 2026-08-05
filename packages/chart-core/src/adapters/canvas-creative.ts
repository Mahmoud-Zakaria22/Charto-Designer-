import type { CanvasRenderer } from "./canvas-core";
import {
  compactNumber,
  drawEmptyState,
  font,
  insetArea,
  mixHex,
  pick,
  rgba,
  roundRect,
  truncate,
} from "./canvas-core";

/**
 * Creative Lab renderers ported from the audited prototype. Each one draws
 * inside the reserved chart area from the immutable payload; none of them reads
 * the DOM or mutates the shared chart specification.
 */

const creativeArea: CanvasRenderer = (context) => {
  const { area, ctx, hitboxes, hover, max, payload, width } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "Creative area needs at least one value.");
    return;
  }

  const min = Math.min(...values, 0);
  const range = Math.max(1, max - min);
  const padX = Math.max(28, width * 0.055);
  const top = area.top + 30;
  const bottom = area.bottom - 46;
  const plotWidth = width - padX * 2;
  const points = values.map((value, index) => ({
    value,
    x:
      area.left +
      padX +
      (values.length === 1
        ? plotWidth / 2
        : (plotWidth * index) / (values.length - 1)),
    y: bottom - ((value - min) / range) * (bottom - top),
  }));

  ctx.strokeStyle = payload.dark
    ? "rgba(255,255,255,.10)"
    : "rgba(16,32,51,.08)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 7]);
  for (let index = 0; index < 4; index += 1) {
    const y = top + ((bottom - top) * index) / 3;
    ctx.beginPath();
    ctx.moveTo(area.left + 12, y);
    ctx.lineTo(area.right - 12, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const areaPath = new Path2D();
  const linePath = new Path2D();
  points.forEach((point, index) => {
    if (index === 0) {
      linePath.moveTo(point.x, point.y);
      areaPath.moveTo(point.x, bottom);
      areaPath.lineTo(point.x, point.y);
      return;
    }
    const previous = points[index - 1];
    if (!previous) return;
    const midX = (previous.x + point.x) / 2;
    linePath.bezierCurveTo(midX, previous.y, midX, point.y, point.x, point.y);
    areaPath.bezierCurveTo(midX, previous.y, midX, point.y, point.x, point.y);
  });
  const last = points[points.length - 1];
  if (last) {
    areaPath.lineTo(last.x, bottom);
    areaPath.closePath();
  }

  const fill = ctx.createLinearGradient(0, top, 0, bottom);
  fill.addColorStop(0, rgba(pick(payload.palette, 0), 0.46));
  fill.addColorStop(0.55, rgba(pick(payload.palette, 1), 0.18));
  fill.addColorStop(1, rgba(pick(payload.palette, 2), 0.03));
  ctx.fillStyle = fill;
  ctx.fill(areaPath);

  ctx.strokeStyle = pick(payload.palette, 0);
  ctx.lineWidth = Math.max(3, Math.min(6, payload.barRadius / 4));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = rgba(pick(payload.palette, 0), 0.22);
  ctx.shadowBlur = 16;
  ctx.stroke(linePath);
  ctx.shadowBlur = 0;

  const labelStep = Math.max(1, Math.ceil(points.length / 5));
  points.forEach((point, index) => {
    const isHovered = hover === index;
    hitboxes.push({ h: 44, w: 36, x: point.x - 18, y: point.y - 22 });
    ctx.fillStyle = payload.dark ? "#071427" : "#FFFFFF";
    ctx.strokeStyle = pick(payload.palette, index);
    ctx.lineWidth = isHovered ? 4 : 3;
    ctx.beginPath();
    ctx.arc(point.x, point.y, isHovered ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isHovered || payload.showLabels) {
      ctx.fillStyle = payload.dark
        ? "rgba(7,20,39,.88)"
        : "rgba(255,255,255,.94)";
      ctx.strokeStyle = rgba(pick(payload.palette, index), 0.28);
      roundRect(ctx, point.x - 35, point.y - 42, 70, 24, 12, true, true);
      ctx.fillStyle = payload.textColor;
      ctx.font = font(900, 11);
      ctx.textAlign = "center";
      ctx.fillText(compactNumber(point.value), point.x, point.y - 26);
    }

    if (index % labelStep === 0 || index === points.length - 1) {
      ctx.fillStyle = payload.mutedColor;
      ctx.font = font(800, 11);
      ctx.textAlign = "center";
      ctx.fillText(
        truncate(payload.labels[index], 10),
        point.x,
        area.bottom - 12,
      );
    }
  });
};

const sankeyFlow: CanvasRenderer = (context) => {
  const { area, ctx, height, hitboxes, hover, payload, width } = context;
  const flows = payload.labels.slice(0, 9).map((raw, index) => {
    const parts = String(raw ?? "").split(/\s*(?:->|→|>|to)\s*/iu);
    return {
      color: pick(payload.palette, index),
      source: (parts[0] ?? "Source").trim() || "Source",
      target: (parts[1] ?? `Target ${index + 1}`).trim(),
      value: Math.max(1, payload.values[index] ?? 1),
    };
  });
  if (!flows.length) {
    drawEmptyState(context, "Sankey needs 'Source > Target' rows.");
    return;
  }

  const total = flows.reduce((sum, flow) => sum + flow.value, 0) || 1;
  const leftX = area.left + Math.min(70, width * 0.12);
  const rightX = area.right - Math.min(190, width * 0.25);
  const nodeWidth = Math.min(142, Math.max(104, width * 0.18));
  const usableHeight = height - 108;
  const gap = Math.max(7, Math.min(12, (usableHeight / flows.length) * 0.08));

  ctx.save();
  ctx.fillStyle = payload.dark
    ? "rgba(255,255,255,.07)"
    : "rgba(255,255,255,.62)";
  ctx.strokeStyle = payload.dark
    ? "rgba(255,255,255,.12)"
    : "rgba(16,32,51,.07)";
  ctx.lineWidth = 1;
  roundRect(
    ctx,
    area.left + 10,
    area.top + 14,
    width - 20,
    height - 28,
    18,
    true,
    true,
  );
  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(900, 11);
  ctx.textAlign = "left";
  ctx.fillText("SOURCE", leftX, area.top + 34);
  ctx.fillText("TARGET", rightX, area.top + 34);
  ctx.restore();

  let sourceY = area.top + 50;
  let targetY = area.top + 50;
  const blocks = flows.map((flow) => {
    const blockHeight = Math.max(
      24,
      Math.min(58, (usableHeight * flow.value) / total - gap),
    );
    const source = { center: sourceY + blockHeight / 2, y: sourceY };
    const target = { center: targetY + blockHeight / 2, y: targetY };
    sourceY += blockHeight + gap;
    targetY += blockHeight + gap;
    return { flow, height: blockHeight, source, target };
  });

  blocks.forEach((block, index) => {
    const isHovered = hover === index;
    hitboxes.push({
      h: 48,
      w: rightX - leftX + nodeWidth,
      x: leftX,
      y: Math.min(block.source.center, block.target.center) - 24,
    });
    ctx.beginPath();
    ctx.moveTo(leftX + nodeWidth, block.source.center);
    ctx.bezierCurveTo(
      leftX + nodeWidth + (rightX - leftX - nodeWidth) * 0.42,
      block.source.center,
      rightX - (rightX - leftX - nodeWidth) * 0.38,
      block.target.center,
      rightX,
      block.target.center,
    );
    ctx.strokeStyle = rgba(block.flow.color, isHovered ? 0.78 : 0.5);
    ctx.lineWidth = Math.max(
      8,
      Math.min(34, Math.sqrt(block.flow.value / total) * 46),
    );
    ctx.lineCap = "round";
    ctx.shadowColor = rgba(block.flow.color, isHovered ? 0.28 : 0.12);
    ctx.shadowBlur = isHovered ? 14 : 7;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  blocks.forEach((block, index) => {
    const isHovered = hover === index;
    ctx.fillStyle = rgba(block.flow.color, isHovered ? 0.98 : 0.88);
    roundRect(
      ctx,
      leftX,
      block.source.y,
      nodeWidth,
      block.height,
      10,
      true,
      false,
    );
    ctx.fillStyle = "#FFFFFF";
    ctx.font = font(900, 11);
    ctx.textAlign = "left";
    ctx.fillText(
      truncate(block.flow.source, 16),
      leftX + 10,
      block.source.center - 2,
    );
    ctx.font = font(800, 10);
    ctx.fillStyle = "rgba(255,255,255,.78)";
    ctx.fillText(
      compactNumber(block.flow.value),
      leftX + 10,
      block.source.center + 13,
    );

    ctx.fillStyle = isHovered
      ? rgba(block.flow.color, 0.98)
      : payload.dark
        ? "rgba(255,255,255,.14)"
        : "rgba(16,32,51,.08)";
    roundRect(
      ctx,
      rightX,
      block.target.y,
      nodeWidth,
      block.height,
      10,
      true,
      false,
    );
    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 11);
    ctx.fillText(
      truncate(block.flow.target, 16),
      rightX + 10,
      block.target.center - 3,
    );
    ctx.fillStyle = payload.mutedColor;
    ctx.font = font(800, 10);
    ctx.fillText(
      compactNumber(block.flow.value),
      rightX + 10,
      block.target.center + 13,
    );
  });
};

const radialTreemap: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, hitboxes, hover, payload, width } =
    context;
  const values = payload.values;
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  let angle = -Math.PI / 2;
  const outer = Math.min(width, height) * 0.43;
  const inner = outer * 0.26;

  values.forEach((value, index) => {
    const slice = Math.max(0.035, (value / total) * Math.PI * 2);
    const r0 = inner + (index % 3) * 12;
    const r1 = outer - (index % 2) * 10;
    const mid = angle + slice / 2;
    const isHovered = hover === index;
    hitboxes.push({
      h: 48,
      w: 64,
      x: centerX + (Math.cos(mid) * (r0 + r1)) / 2 - 32,
      y: centerY + (Math.sin(mid) * (r0 + r1)) / 2 - 24,
    });

    ctx.beginPath();
    ctx.arc(centerX, centerY, r1, angle + 0.012, angle + slice - 0.012);
    ctx.arc(centerX, centerY, r0, angle + slice - 0.012, angle + 0.012, true);
    ctx.closePath();
    const gradient = ctx.createRadialGradient(
      centerX,
      centerY,
      r0,
      centerX,
      centerY,
      r1,
    );
    gradient.addColorStop(0, rgba(pick(payload.palette, index), 0.54));
    gradient.addColorStop(
      1,
      rgba(pick(payload.palette, index), isHovered ? 1 : 0.84),
    );
    ctx.fillStyle = gradient;
    ctx.shadowColor = rgba(pick(payload.palette, index), 0.2);
    ctx.shadowBlur = isHovered ? 18 : 7;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = payload.dark
      ? "rgba(7,20,39,.76)"
      : "rgba(255,255,255,.86)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const share = Math.round((value / total) * 100);
    if (share >= 7 || isHovered) {
      ctx.fillStyle = share > 12 ? "#FFFFFF" : payload.textColor;
      ctx.font = font(900, 11);
      ctx.textAlign = "center";
      ctx.fillText(
        `${share}%`,
        centerX + (Math.cos(mid) * (r0 + r1)) / 2,
        centerY + (Math.sin(mid) * (r0 + r1)) / 2 + 4,
      );
    }
    angle += slice;
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, inner * 0.78, 0, Math.PI * 2);
  ctx.fillStyle = payload.dark ? "rgba(7,20,39,.92)" : "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = payload.textColor;
  ctx.textAlign = "center";
  ctx.font = font(900, 15);
  ctx.fillText("Total", centerX, centerY - 3);
  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(800, 12);
  ctx.fillText(compactNumber(total), centerX, centerY + 16);
};

const proHeatMap: CanvasRenderer = (context) => {
  const {
    centerX,
    centerY,
    ctx,
    height,
    hitboxes,
    hover,
    max,
    payload,
    width,
  } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "Professional heat map needs at least one value.");
    return;
  }

  const columns = Math.min(6, Math.ceil(Math.sqrt(values.length)));
  const rows = Math.ceil(values.length / columns);
  const gap = 7;
  const cellWidth = Math.min(96, (width - gap * (columns - 1) - 24) / columns);
  const cellHeight = Math.min(58, (height - gap * (rows - 1) - 32) / rows);
  const startX = centerX - (columns * cellWidth + (columns - 1) * gap) / 2;
  const startY = centerY - (rows * cellHeight + (rows - 1) * gap) / 2;

  values.forEach((value, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = startX + column * (cellWidth + gap);
    const y = startY + row * (cellHeight + gap);
    const intensity = max ? value / max : 0;
    const isHovered = hover === index;
    hitboxes.push({ h: cellHeight, w: cellWidth, x, y });

    const gradient = ctx.createLinearGradient(
      x,
      y,
      x + cellWidth,
      y + cellHeight,
    );
    gradient.addColorStop(
      0,
      rgba(pick(payload.palette, 0), 0.1 + intensity * 0.32),
    );
    gradient.addColorStop(
      0.55,
      rgba(pick(payload.palette, 1), 0.18 + intensity * 0.5),
    );
    gradient.addColorStop(
      1,
      rgba(pick(payload.palette, 2), 0.26 + intensity * 0.6),
    );
    ctx.fillStyle = gradient;
    ctx.strokeStyle = isHovered
      ? rgba(pick(payload.palette, 2), 0.92)
      : payload.dark
        ? "rgba(255,255,255,.12)"
        : "rgba(16,32,51,.08)";
    ctx.lineWidth = isHovered ? 3 : 1.3;
    roundRect(
      ctx,
      x,
      y,
      cellWidth,
      cellHeight,
      Math.min(8, payload.barRadius),
      true,
      true,
    );

    ctx.fillStyle = intensity > 0.55 ? "#FFFFFF" : payload.textColor;
    ctx.textAlign = "center";
    ctx.font = font(900, 15);
    ctx.fillText(
      compactNumber(value),
      x + cellWidth / 2,
      y + cellHeight / 2 + 2,
    );
    ctx.font = font(800, 10);
    ctx.fillStyle =
      intensity > 0.55 ? "rgba(255,255,255,.78)" : payload.mutedColor;
    ctx.fillText(
      truncate(payload.labels[index], 12),
      x + cellWidth / 2,
      y + cellHeight - 10,
    );
  });
};

const heatMapMatrix: CanvasRenderer = (context) => {
  const { area, centerX, ctx, height, hitboxes, hover, payload, width } =
    context;
  const columnLabels = payload.seriesLabels;
  const matrix = payload.matrix;
  if (!columnLabels.length || !matrix.length) {
    drawEmptyState(context, "A heat map matrix needs two or more measures.");
    return;
  }

  const flat = matrix.flat().filter((value) => Number.isFinite(value));
  const min = flat.length ? Math.min(...flat) : 0;
  const max = flat.length ? Math.max(...flat) : 1;
  const labelWidth = 64;
  const gap = 3;
  const availableWidth = width - labelWidth - 30;
  const availableHeight = height - 54 - 52 - 16;
  const cell = Math.min(
    54,
    availableWidth / columnLabels.length,
    availableHeight / matrix.length,
  );
  const gridWidth = cell * columnLabels.length;
  const gridHeight = cell * matrix.length;
  const startX = centerX - gridWidth / 2 + 18;
  const startY = area.top + 44;
  const low = "#DDEEFF";
  const mid = "#3D8BFF";
  const high = "#6627D9";
  const heatColor = (ratio: number) =>
    ratio < 0.5
      ? mixHex(low, mid, ratio * 2)
      : mixHex(mid, high, (ratio - 0.5) * 2);

  ctx.fillStyle = payload.dark
    ? "rgba(255,255,255,.10)"
    : "rgba(240,246,255,.72)";
  roundRect(
    ctx,
    startX - 14,
    startY - 14,
    gridWidth + 28,
    gridHeight + 28,
    14,
    true,
    false,
  );

  matrix.forEach((row, rowIndex) => {
    ctx.fillStyle = payload.textColor;
    ctx.textAlign = "right";
    ctx.font = font(900, 12);
    ctx.fillText(
      truncate(payload.labels[rowIndex], 9),
      startX - 16,
      startY + rowIndex * cell + cell / 2 + 4,
    );
    columnLabels.forEach((columnLabel, columnIndex) => {
      const value = row[columnIndex] ?? 0;
      const ratio = (value - min) / Math.max(1, max - min);
      const x = startX + columnIndex * cell;
      const y = startY + rowIndex * cell;
      const hitIndex = rowIndex * columnLabels.length + columnIndex;
      const isHovered = hover === hitIndex;
      hitboxes.push({ h: cell, w: cell, x, y });

      ctx.fillStyle = heatColor(ratio);
      ctx.strokeStyle = isHovered
        ? "#FFFFFF"
        : payload.dark
          ? "rgba(7,20,39,.70)"
          : "rgba(255,255,255,.86)";
      ctx.lineWidth = isHovered ? 3 : 1.2;
      roundRect(
        ctx,
        x + gap / 2,
        y + gap / 2,
        cell - gap,
        cell - gap,
        4,
        true,
        true,
      );

      if (isHovered) {
        ctx.fillStyle = payload.dark
          ? "rgba(7,20,39,.92)"
          : "rgba(255,255,255,.95)";
        ctx.strokeStyle = rgba(high, 0.24);
        roundRect(ctx, x + cell / 2 - 35, y - 32, 70, 24, 12, true, true);
        ctx.fillStyle = payload.textColor;
        ctx.textAlign = "center";
        ctx.font = font(900, 11);
        ctx.fillText(
          `${truncate(columnLabel, 8)}: ${Math.round(value)}`,
          x + cell / 2,
          y - 16,
        );
      }
    });
  });

  columnLabels.forEach((label, index) => {
    ctx.fillStyle = payload.textColor;
    ctx.textAlign = "center";
    ctx.font = font(900, 12);
    ctx.fillText(
      truncate(label, 10),
      startX + index * cell + cell / 2,
      startY + gridHeight + 24,
    );
  });

  const legendWidth = Math.min(270, gridWidth * 0.82);
  const legendX = startX + (gridWidth - legendWidth) / 2;
  const legendY = startY + gridHeight + 60;
  const legend = ctx.createLinearGradient(legendX, 0, legendX + legendWidth, 0);
  legend.addColorStop(0, low);
  legend.addColorStop(0.5, mid);
  legend.addColorStop(1, high);
  ctx.fillStyle = legend;
  roundRect(ctx, legendX, legendY, legendWidth, 13, 7, true, false);
  ctx.strokeStyle = payload.dark
    ? "rgba(255,255,255,.20)"
    : "rgba(16,32,51,.10)";
  ctx.lineWidth = 1;
  roundRect(ctx, legendX, legendY, legendWidth, 13, 7, false, true);
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 12);
  ctx.textAlign = "left";
  ctx.fillText(`Min ${compactNumber(min)}`, legendX, legendY + 34);
  ctx.textAlign = "right";
  ctx.fillText(
    `Max ${compactNumber(max)}`,
    legendX + legendWidth,
    legendY + 34,
  );
  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(800, 10);
  ctx.textAlign = "center";
  ctx.fillText("Low", legendX, legendY - 8);
  ctx.fillText("High", legendX + legendWidth, legendY - 8);
};

const radialBurst: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, max, payload, width } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "Radial burst needs at least one value.");
    return;
  }
  const outer = Math.min(width, height) * 0.43;
  const inner = outer * 0.28;

  values.forEach((value, index) => {
    const step = (Math.PI * 2) / values.length;
    const from = -Math.PI / 2 + step * index + 0.035;
    const to = -Math.PI / 2 + step * (index + 1) - 0.035;
    const radius = inner + (outer - inner) * (value / max);
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, from, to);
    ctx.arc(centerX, centerY, inner, to, from, true);
    ctx.closePath();
    const gradient = ctx.createRadialGradient(
      centerX,
      centerY,
      inner,
      centerX,
      centerY,
      radius,
    );
    gradient.addColorStop(0, rgba(pick(payload.palette, index + 1), 0.48));
    gradient.addColorStop(1, rgba(pick(payload.palette, index), 0.95));
    ctx.fillStyle = gradient;
    ctx.shadowColor = rgba(pick(payload.palette, index), 0.28);
    ctx.shadowBlur = 18;
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(centerX, centerY, inner * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = payload.dark
    ? "rgba(255,255,255,.08)"
    : "rgba(255,255,255,.86)";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 26);
  ctx.fillText(compactNumber(max), centerX, centerY + 5);
  ctx.font = font(800, 11);
  ctx.fillStyle = payload.mutedColor;
  ctx.fillText("Peak signal", centerX, centerY + 25);
};

const spiralBar: CanvasRenderer = (context) => {
  const { area, centerX, centerY, ctx, height, max, payload, width } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "Spiral bars need at least one value.");
    return;
  }
  const turns = Math.max(values.length, 8);
  ctx.lineCap = "round";

  values.forEach((value, index) => {
    const progress = index / Math.max(turns - 1, 1);
    const angle = progress * Math.PI * 3.2 - Math.PI / 2;
    const radius = Math.min(width, height) * (0.08 + progress * 0.31);
    const length = 22 + 86 * (value / max);
    ctx.strokeStyle = pick(payload.palette, index);
    ctx.lineWidth = 10;
    ctx.shadowColor = rgba(pick(payload.palette, index), 0.25);
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(
      centerX + Math.cos(angle) * radius,
      centerY + Math.sin(angle) * radius,
    );
    ctx.lineTo(
      centerX + Math.cos(angle) * (radius + length),
      centerY + Math.sin(angle) * (radius + length),
    );
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(
      centerX + Math.cos(angle) * (radius + length),
      centerY + Math.sin(angle) * (radius + length),
      3.2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });
  ctx.shadowBlur = 0;
  ctx.textAlign = "center";
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 18);
  ctx.fillText("Spiral momentum", centerX, area.bottom - 8);
};

const waffle: CanvasRenderer = (context) => {
  const { area, centerX, centerY, ctx, height, payload, width } = context;
  const value = Math.max(0, Math.min(100, payload.values[0] ?? 0));
  const filled = Math.round(value);
  const size = Math.min(width, height) / 13;
  const startX = centerX - size * 5;
  const startY = centerY - size * 5;

  for (let index = 0; index < 100; index += 1) {
    const x = startX + (index % 10) * size;
    const y = startY + Math.floor(index / 10) * size;
    ctx.fillStyle =
      index < filled
        ? pick(payload.palette, index)
        : payload.dark
          ? "rgba(255,255,255,.10)"
          : "rgba(16,32,51,.08)";
    roundRect(ctx, x, y, size * 0.74, size * 0.74, 4, true, false);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 32);
  ctx.fillText(`${filled}%`, centerX, area.top + 34);
  ctx.font = font(800, 12);
  ctx.fillStyle = payload.mutedColor;
  ctx.fillText(
    String(payload.labels[0] ?? "Completion"),
    centerX,
    area.top + 54,
  );
};

const orbitBubble: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, max, payload, width } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "Orbit bubbles need at least one value.");
    return;
  }

  values.forEach((value, index) => {
    const angle = -Math.PI / 2 + index * ((Math.PI * 2) / values.length);
    const orbit = Math.min(width, height) * (0.17 + (index % 3) * 0.085);
    const x = centerX + Math.cos(angle) * orbit;
    const y = centerY + Math.sin(angle) * orbit;
    const radius = 12 + 26 * (value / max);

    ctx.beginPath();
    ctx.arc(centerX, centerY, orbit, 0, Math.PI * 2);
    ctx.strokeStyle = payload.dark
      ? "rgba(255,255,255,.08)"
      : "rgba(16,32,51,.055)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const gradient = ctx.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.35,
      2,
      x,
      y,
      radius,
    );
    gradient.addColorStop(0, "rgba(255,255,255,.95)");
    gradient.addColorStop(0.32, rgba(pick(payload.palette, index), 0.78));
    gradient.addColorStop(1, rgba(pick(payload.palette, index + 2), 0.9));
    ctx.fillStyle = gradient;
    ctx.shadowColor = rgba(pick(payload.palette, index), 0.24);
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 10);
    ctx.textAlign = "center";
    ctx.fillText(truncate(payload.labels[index], 11), x, y + radius + 14);
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
  ctx.fillStyle = payload.dark
    ? "rgba(255,255,255,.10)"
    : "rgba(255,255,255,.82)";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 13);
  ctx.fillText("CORE", centerX, centerY + 4);
};

const funnel: CanvasRenderer = (context) => {
  const { area, centerX, ctx, height, max, payload, width } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "A funnel needs at least one stage.");
    return;
  }

  const topY = area.top + 20;
  const stepHeight = Math.min(54, (height - 20) / values.length);
  const maxWidth = width * 0.86;

  values.forEach((value, index) => {
    const share = Math.max(0.16, value / max);
    const nextShare = Math.max(0.16, (values[index + 1] ?? value * 0.72) / max);
    const y = topY + index * stepHeight;
    const topWidth = maxWidth * share;
    const bottomWidth = maxWidth * nextShare;
    const gradient = ctx.createLinearGradient(
      centerX - topWidth / 2,
      y,
      centerX + topWidth / 2,
      y + stepHeight,
    );
    gradient.addColorStop(0, rgba(pick(payload.palette, index), 0.95));
    gradient.addColorStop(1, rgba(pick(payload.palette, index + 1), 0.72));

    ctx.beginPath();
    ctx.moveTo(centerX - topWidth / 2, y);
    ctx.lineTo(centerX + topWidth / 2, y);
    ctx.lineTo(centerX + bottomWidth / 2, y + stepHeight - 4);
    ctx.lineTo(centerX - bottomWidth / 2, y + stepHeight - 4);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.shadowColor = rgba(pick(payload.palette, index), 0.2);
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#FFFFFF";
    ctx.font = font(900, 13);
    ctx.textAlign = "center";
    ctx.fillText(
      `${truncate(payload.labels[index] ?? "Stage", 18)} · ${compactNumber(value)}`,
      centerX,
      y + stepHeight * 0.55,
    );
  });
};

const creativeColumns: CanvasRenderer = (context) => {
  const { area, ctx, hitboxes, hover, max, payload, width } = context;
  const values = payload.values;
  const variant = payload.chartType;
  if (!values.length) {
    drawEmptyState(context, "Creative columns need at least one value.");
    return;
  }

  const gap = Math.max(12, width / (values.length * 4));
  const columnWidth = Math.max(
    20,
    (width - gap * (values.length - 1)) / values.length,
  );

  values.forEach((value, index) => {
    const x = area.left + index * (columnWidth + gap);
    const barHeight = Math.max(
      8,
      (area.bottom - area.top - 46) * (value / max),
    );
    const y = area.bottom - barHeight - 24;
    const color = pick(payload.palette, index);

    if (variant === "columnWave") {
      const gradient = ctx.createLinearGradient(0, y, 0, area.bottom);
      gradient.addColorStop(0, rgba(color, 0.96));
      gradient.addColorStop(1, rgba(pick(payload.palette, index + 2), 0.52));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x, area.bottom - 24);
      ctx.lineTo(x, y + 12);
      ctx.bezierCurveTo(
        x + columnWidth * 0.2,
        y - 10,
        x + columnWidth * 0.8,
        y + 28,
        x + columnWidth,
        y + 8,
      );
      ctx.lineTo(x + columnWidth, area.bottom - 24);
      ctx.closePath();
      ctx.fill();
    } else if (variant === "columnCapsule") {
      const trackTop = area.top + 26;
      const trackBottom = area.bottom - 34;
      const trackHeight = trackBottom - trackTop;
      const ratio =
        max <= 100
          ? Math.max(0, Math.min(1, value / 100))
          : max
            ? value / max
            : 0;
      const share = max <= 100 ? Math.round(value) : Math.round(ratio * 100);
      const isHovered = hover === index;
      hitboxes.push({
        h: trackHeight + 74,
        w: columnWidth + 16,
        x: x - 8,
        y: trackTop - 42,
      });

      ctx.fillStyle = payload.dark
        ? "rgba(255,255,255,.10)"
        : "rgba(16,32,51,.065)";
      ctx.strokeStyle = isHovered
        ? rgba(color, 0.72)
        : payload.dark
          ? "rgba(255,255,255,.18)"
          : "rgba(16,32,51,.09)";
      ctx.lineWidth = isHovered ? 3 : 1.5;
      roundRect(
        ctx,
        x,
        trackTop,
        columnWidth,
        trackHeight,
        columnWidth / 2,
        true,
        true,
      );

      const fillHeight = value > 0 ? Math.max(8, trackHeight * ratio) : 0;
      const fillY = trackBottom - fillHeight;
      if (fillHeight > 0) {
        const gradient = ctx.createLinearGradient(x, fillY, x, trackBottom);
        gradient.addColorStop(0, rgba(color, 1));
        gradient.addColorStop(1, rgba(pick(payload.palette, index + 1), 0.62));
        ctx.fillStyle = gradient;
        roundRect(
          ctx,
          x,
          fillY,
          columnWidth,
          fillHeight,
          columnWidth / 2,
          true,
          false,
        );
        ctx.fillStyle = payload.dark ? "rgba(255,255,255,.95)" : "#FFFFFF";
        ctx.beginPath();
        ctx.arc(
          x + columnWidth / 2,
          Math.max(fillY + columnWidth / 2, trackTop + columnWidth / 2),
          Math.max(4, columnWidth * 0.22),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      const badgeY = Math.max(area.top + 12, fillY - 31);
      ctx.fillStyle = payload.dark
        ? "rgba(7,20,39,.88)"
        : "rgba(255,255,255,.92)";
      ctx.strokeStyle = rgba(color, 0.3);
      ctx.lineWidth = 1.5;
      roundRect(ctx, x + columnWidth / 2 - 30, badgeY, 60, 24, 12, true, true);
      ctx.fillStyle = color;
      ctx.font = font(900, 12);
      ctx.textAlign = "center";
      ctx.fillText(`${share}%`, x + columnWidth / 2, badgeY + 16);
      if (isHovered) {
        ctx.fillStyle = payload.dark ? "rgba(255,255,255,.95)" : "#162A35";
        ctx.font = font(900, 11);
        ctx.fillText(compactNumber(value), x + columnWidth / 2, badgeY - 8);
      }
    } else {
      let stackY = area.bottom - 24;
      [0.42, 0.31, 0.27].forEach((share, sliceIndex) => {
        const sliceHeight = barHeight * share;
        stackY -= sliceHeight;
        ctx.fillStyle = rgba(
          pick(payload.palette, index + sliceIndex),
          sliceIndex === 0 ? 0.96 : 0.78,
        );
        roundRect(
          ctx,
          x,
          stackY,
          columnWidth,
          Math.max(3, sliceHeight - 2),
          sliceIndex === 0 ? 10 : 5,
          true,
          false,
        );
      });
    }

    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 12);
    ctx.textAlign = "center";
    ctx.fillText(
      truncate(payload.labels[index], 10),
      x + columnWidth / 2,
      area.bottom - 6,
    );
  });
};

const heatMap: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, max, payload, width } = context;
  const values = payload.values;
  if (!values.length) {
    drawEmptyState(context, "A heat map needs at least one value.");
    return;
  }

  const columns = Math.ceil(Math.sqrt(values.length));
  const rows = Math.ceil(values.length / columns);
  const gap = 8;
  const cell = Math.min(
    (width - gap * (columns - 1)) / columns,
    (height - gap * (rows - 1)) / rows,
    74,
  );
  const startX = centerX - (columns * cell + (columns - 1) * gap) / 2;
  const startY = centerY - (rows * cell + (rows - 1) * gap) / 2;

  values.forEach((value, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = startX + column * (cell + gap);
    const y = startY + row * (cell + gap);
    const intensity = value / max;
    const gradient = ctx.createLinearGradient(x, y, x + cell, y + cell);
    gradient.addColorStop(
      0,
      rgba(pick(payload.palette, 0), 0.2 + intensity * 0.45),
    );
    gradient.addColorStop(
      1,
      rgba(pick(payload.palette, index + 1), 0.45 + intensity * 0.45),
    );
    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, cell, cell, 8, true, false);
    ctx.fillStyle = intensity > 0.55 ? "#FFFFFF" : payload.textColor;
    ctx.font = font(900, 12);
    ctx.textAlign = "center";
    ctx.fillText(compactNumber(value), x + cell / 2, y + cell / 2 + 4);
  });
};

const advancedPie: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, payload, width } = context;
  const values = payload.values;
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  let angle = -Math.PI / 2;
  const radius = Math.min(width, height) * 0.36;

  values.forEach((value, index) => {
    const slice = (value / total) * Math.PI * 2;
    const mid = angle + slice / 2;
    const offset = 12 + (index % 2) * 6;
    const ox = Math.cos(mid) * offset;
    const oy = Math.sin(mid) * offset;

    ctx.beginPath();
    ctx.moveTo(centerX + ox, centerY + oy);
    ctx.arc(centerX + ox, centerY + oy, radius, angle, angle + slice);
    ctx.closePath();
    const gradient = ctx.createRadialGradient(
      centerX + ox,
      centerY + oy,
      radius * 0.2,
      centerX + ox,
      centerY + oy,
      radius,
    );
    gradient.addColorStop(0, rgba(pick(payload.palette, index), 0.76));
    gradient.addColorStop(1, pick(payload.palette, index));
    ctx.fillStyle = gradient;
    ctx.shadowColor = rgba(pick(payload.palette, index), 0.22);
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 11);
    ctx.textAlign = "center";
    ctx.fillText(
      `${Math.round((value / total) * 100)}%`,
      centerX + Math.cos(mid) * (radius + 42),
      centerY + Math.sin(mid) * (radius + 30),
    );
    angle += slice;
  });

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = payload.dark ? "rgba(7,20,39,.92)" : "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 15);
  ctx.textAlign = "center";
  ctx.fillText("Share", centerX, centerY + 5);
};

const radialRace: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, max, payload, width } = context;
  const values = payload.values.slice(0, 6);
  if (!values.length) {
    drawEmptyState(context, "Radial race needs at least one row.");
    return;
  }
  const baseRadius = Math.min(width, height) * 0.18;
  ctx.lineCap = "round";

  values.forEach((value, index) => {
    const radius = baseRadius + index * 22;
    ctx.strokeStyle = payload.dark
      ? "rgba(255,255,255,.10)"
      : "rgba(16,32,51,.08)";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, -Math.PI * 0.72, Math.PI * 0.72);
    ctx.stroke();
    ctx.strokeStyle = pick(payload.palette, index);
    ctx.beginPath();
    ctx.arc(
      centerX,
      centerY,
      radius,
      -Math.PI * 0.72,
      -Math.PI * 0.72 + Math.PI * 1.44 * (value / max),
    );
    ctx.stroke();
    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 11);
    ctx.textAlign = "left";
    ctx.fillText(
      truncate(payload.labels[index], 13),
      centerX + radius + 12,
      centerY - radius * 0.08,
    );
  });
};

const matrixDots: CanvasRenderer = (context) => {
  const { area, centerX, ctx, max, payload } = context;
  const values = payload.values.slice(0, 6);
  if (!values.length) {
    drawEmptyState(context, "Matrix dots need at least one row.");
    return;
  }
  const dot = 10;
  const gap = 8;
  const columns = 12;
  const startX = centerX - (columns * (dot + gap) - gap) / 2;
  const startY = area.top + 26;

  values.forEach((value, row) => {
    const filled = Math.round((value / max) * columns);
    for (let column = 0; column < columns; column += 1) {
      ctx.fillStyle =
        column < filled
          ? pick(payload.palette, row)
          : payload.dark
            ? "rgba(255,255,255,.10)"
            : "rgba(16,32,51,.08)";
      ctx.beginPath();
      ctx.arc(
        startX + column * (dot + gap),
        startY + row * 34,
        dot / 2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 11);
    ctx.textAlign = "left";
    ctx.fillText(
      truncate(payload.labels[row], 15),
      startX + columns * (dot + gap) + 8,
      startY + row * 34 + 4,
    );
  });
};

const slopeRibbon: CanvasRenderer = (context) => {
  const { area, centerX, ctx, height, payload, width } = context;
  const pairs = payload.labels
    .map((label, index) => ({
      after:
        payload.matrix[index]?.[1] ??
        (payload.values[index] ?? 0) * (0.72 + index * 0.08),
      before: payload.matrix[index]?.[0] ?? payload.values[index] ?? 0,
      label: String(label),
    }))
    .slice(0, 6);
  if (!pairs.length) {
    drawEmptyState(context, "A slope ribbon needs before and after measures.");
    return;
  }

  const leftX = area.left + width * 0.18;
  const rightX = area.right - width * 0.18;
  const all = pairs.flatMap((pair) => [pair.before, pair.after]);
  const min = Math.min(...all, 0);
  const max = Math.max(...all, 1);
  const scaleY = (value: number) =>
    area.bottom - 34 - ((value - min) / (max - min || 1)) * (height - 70);

  pairs.forEach((pair, index) => {
    const y1 = scaleY(pair.before);
    const y2 = scaleY(pair.after);
    ctx.strokeStyle = rgba(pick(payload.palette, index), 0.34);
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(leftX, y1);
    ctx.bezierCurveTo(centerX, y1, centerX, y2, rightX, y2);
    ctx.stroke();
    ctx.fillStyle = pick(payload.palette, index);
    ctx.beginPath();
    ctx.arc(leftX, y1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rightX, y2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 11);
    ctx.textAlign = "center";
    ctx.fillText(truncate(pair.label, 13), centerX, (y1 + y2) / 2 - 6);
  });

  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(900, 12);
  ctx.textAlign = "center";
  ctx.fillText(payload.seriesLabels[0] ?? "Before", leftX, area.bottom - 8);
  ctx.fillText(payload.seriesLabels[1] ?? "After", rightX, area.bottom - 8);
};

export const CREATIVE_RENDERERS: Record<string, CanvasRenderer> = {
  advancedPie,
  columnCapsule: creativeColumns,
  columnStackedCreative: creativeColumns,
  columnWave: creativeColumns,
  creativeArea,
  funnel,
  heatMap,
  heatMapMatrix,
  matrixDots,
  orbitBubble,
  proHeatMap,
  radialBurst,
  radialRace,
  radialTreemap,
  sankeyFlow,
  slopeRibbon,
  spiralBar,
  waffle,
};

export { insetArea };
