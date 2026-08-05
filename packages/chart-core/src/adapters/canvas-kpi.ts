import type { CanvasRenderer } from "./canvas-core";
import {
  compactNumber,
  drawEmptyState,
  font,
  pick,
  rgba,
  roundRect,
} from "./canvas-core";

/**
 * KPI and gauge renderers ported from the audited prototype. Values are read as
 * percentages where the prototype did, and clamped so a malformed row cannot
 * draw outside the reserved chart area.
 */

function percent(value: number | undefined): number {
  return Math.max(0, Math.min(100, Number(value ?? 0)));
}

const batteryKpi: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const rows = payload.labels.slice(0, 4);
  if (!rows.length) {
    drawEmptyState(context, "Battery KPI needs at least one row.");
    return;
  }

  rows.forEach((label, index) => {
    const value = percent(payload.values[index]);
    const x = area.left + 30;
    const y = area.top + 25 + index * 85;
    const width = area.right - area.left - 90;
    const height = 34;

    ctx.fillStyle = payload.dark
      ? "rgba(255,255,255,.12)"
      : "rgba(210,220,235,.35)";
    ctx.strokeStyle = payload.dark
      ? "rgba(255,255,255,.25)"
      : "rgba(28,45,89,.14)";
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, width, height, 16, true, true);
    ctx.fillStyle = pick(payload.palette, index);
    roundRect(ctx, x, y, (width * value) / 100, height, 16, true, false);

    ctx.fillStyle = payload.textColor;
    ctx.font = font(900, 15);
    ctx.textAlign = "left";
    ctx.fillText(String(label), x, y - 8);
    ctx.textAlign = "right";
    ctx.fillText(`${Math.round(value)}%`, x + width, y - 8);
    ctx.fillStyle = payload.mutedColor;
    ctx.font = font(800, 11);
    ctx.textAlign = "left";
    ctx.fillText("0", x, y + height + 17);
    ctx.textAlign = "right";
    ctx.fillText("100", x + width, y + height + 17);
  });
};

const thermoKpi: CanvasRenderer = (context) => {
  const { area, centerX, ctx, payload } = context;
  const value = percent(payload.values[0]);
  const label = String(payload.labels[0] ?? "KPI");
  const top = area.top + 25;
  const bottom = area.bottom - 74;
  const height = bottom - top;

  ctx.lineWidth = 26;
  ctx.lineCap = "round";
  ctx.strokeStyle = payload.dark
    ? "rgba(255,255,255,.14)"
    : "rgba(210,220,235,.42)";
  ctx.beginPath();
  ctx.moveTo(centerX, top);
  ctx.lineTo(centerX, bottom);
  ctx.stroke();

  const gradient = ctx.createLinearGradient(0, bottom, 0, top);
  gradient.addColorStop(0, pick(payload.palette, 2));
  gradient.addColorStop(1, pick(payload.palette, 1));
  ctx.strokeStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(centerX, bottom);
  ctx.lineTo(centerX, bottom - (height * value) / 100);
  ctx.stroke();

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(centerX, bottom + 28, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = payload.textColor;
  ctx.textAlign = "center";
  ctx.font = font(900, 34);
  ctx.fillText(`${Math.round(value)}%`, centerX, bottom + 40);
  ctx.font = font(800, 14);
  ctx.fillStyle = payload.mutedColor;
  ctx.fillText(label, centerX, bottom + 68);
};

const kpiTiles: CanvasRenderer = (context) => {
  const { area, ctx, payload } = context;
  const rows = payload.labels.slice(0, 4);
  if (!rows.length) {
    drawEmptyState(context, "KPI tiles need at least one row.");
    return;
  }

  const gap = 18;
  const columns = 2;
  const tileWidth = (area.right - area.left - gap) / columns;
  const tileHeight = Math.min(
    130,
    (area.bottom - area.top - gap - 15) / Math.ceil(rows.length / columns),
  );

  rows.forEach((label, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = area.left + column * (tileWidth + gap);
    const y = area.top + row * (tileHeight + gap) + 15;
    const value = percent(payload.values[index]);

    ctx.fillStyle = payload.dark
      ? "rgba(255,255,255,.10)"
      : "rgba(255,255,255,.65)";
    ctx.strokeStyle = payload.dark
      ? "rgba(255,255,255,.18)"
      : "rgba(28,45,89,.10)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, tileWidth, tileHeight, 24, true, true);
    ctx.fillStyle = pick(payload.palette, index);
    roundRect(
      ctx,
      x + 18,
      y + tileHeight - 24,
      ((tileWidth - 36) * value) / 100,
      9,
      6,
      true,
      false,
    );

    ctx.fillStyle = payload.textColor;
    ctx.textAlign = "left";
    ctx.font = font(900, 32);
    ctx.fillText(`${Math.round(value)}%`, x + 18, y + tileHeight * 0.45);
    ctx.font = font(800, 13);
    ctx.fillStyle = payload.mutedColor;
    ctx.fillText(truncateTile(String(label)), x + 18, y + tileHeight * 0.68);
  });
};

function truncateTile(label: string): string {
  return label.length > 20 ? `${label.slice(0, 19)}…` : label;
}

const npsGauge: CanvasRenderer = (context) => {
  const { centerX, centerY, ctx, height, payload, width } = context;
  const score = Math.max(-100, Math.min(100, Number(payload.values[0] ?? 0)));
  const radius = Math.min(width, height) * 0.36;
  const start = Math.PI;
  const end = Math.PI * 2;
  const baseY = centerY + 42;
  const segments: Array<[number, number, string]> = [
    [Math.PI, Math.PI + Math.PI * 0.36, pick(payload.palette, 3)],
    [
      Math.PI + Math.PI * 0.36,
      Math.PI + Math.PI * 0.7,
      pick(payload.palette, 5),
    ],
    [Math.PI + Math.PI * 0.7, Math.PI * 2, pick(payload.palette, 1)],
  ];

  ctx.lineWidth = 28;
  ctx.lineCap = "round";
  segments.forEach(([from, to, color]) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(centerX, baseY, radius, from, to);
    ctx.stroke();
  });

  ctx.save();
  ctx.translate(centerX, baseY);
  ctx.rotate(start + ((score + 100) / 200) * (end - start));
  ctx.fillStyle = payload.textColor;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(radius - 4, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = payload.dark ? "#FFFFFF" : "#162A35";
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = payload.textColor;
  ctx.font = font(900, 42);
  ctx.fillText(String(Math.round(score)), centerX, baseY + 46);
  ctx.font = font(900, 13);
  ctx.fillStyle = payload.mutedColor;
  ctx.fillText(String(payload.labels[0] ?? "NPS score"), centerX, baseY + 70);
  ctx.font = font(800, 11);
  ctx.fillText("-100", centerX - radius, baseY + 42);
  ctx.fillText("100", centerX + radius, baseY + 42);
};

function addRoundPath(
  path: Path2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  path.moveTo(x + r, y);
  path.arcTo(x + width, y, x + width, y + height, r);
  path.arcTo(x + width, y + height, x, y + height, r);
  path.arcTo(x, y + height, x, y, r);
  path.arcTo(x, y, x + width, y, r);
  path.closePath();
}

function personPath(
  x: number,
  base: number,
  scale: number,
  feminine: boolean,
): Path2D {
  const s = scale;
  const path = new Path2D();
  path.arc(x, base - 132 * s, 21 * s, 0, Math.PI * 2);
  if (feminine) {
    path.moveTo(x - 30 * s, base - 96 * s);
    path.lineTo(x + 30 * s, base - 96 * s);
    path.lineTo(x + 44 * s, base - 18 * s);
    path.lineTo(x - 44 * s, base - 18 * s);
    path.closePath();
  } else {
    addRoundPath(path, x - 28 * s, base - 98 * s, 56 * s, 82 * s, 25 * s);
  }
  addRoundPath(path, x - 56 * s, base - 88 * s, 18 * s, 74 * s, 9 * s);
  addRoundPath(path, x + 38 * s, base - 88 * s, 18 * s, 74 * s, 9 * s);
  addRoundPath(path, x - 24 * s, base - 22 * s, 19 * s, 82 * s, 9 * s);
  addRoundPath(path, x + 5 * s, base - 22 * s, 19 * s, 82 * s, 9 * s);
  return path;
}

const genderPercent: CanvasRenderer = (context) => {
  const { area, centerX, centerY, ctx, hitboxes, hover, payload, width } =
    context;
  const first = percent(payload.values[0] ?? 50);
  const second = percent(payload.values[1] ?? 100 - first);
  const total = Math.max(1, first + second);
  const firstShare = Math.round((first / total) * 100);
  const secondShare = 100 - firstShare;
  const baseY = Math.min(area.bottom - 78, centerY + 78);

  const drawPerson = (
    x: number,
    share: number,
    absolute: number,
    color: string,
    label: string,
    index: number,
  ) => {
    const scale = Math.min(1.08, Math.max(0.9, 0.92 + (share / 100) * 0.22));
    const feminine = /female|women|woman/iu.test(label) || index === 1;
    const path = personPath(x, baseY, scale, feminine);
    const top = baseY - 154 * scale;
    const bottom = baseY + 60 * scale;
    const fillTop = bottom - ((bottom - top) * share) / 100;
    const isHovered = hover === index;
    hitboxes.push({
      h: bottom - top + 92,
      w: 152 * scale,
      x: x - 76 * scale,
      y: top - 10,
    });

    ctx.save();
    ctx.fillStyle = payload.dark
      ? "rgba(255,255,255,.12)"
      : "rgba(16,32,51,.075)";
    ctx.strokeStyle = isHovered
      ? rgba(color, 0.74)
      : payload.dark
        ? "rgba(255,255,255,.22)"
        : "rgba(16,32,51,.12)";
    ctx.lineWidth = isHovered ? 3 : 1.5;
    ctx.fill(path);
    ctx.stroke(path);
    ctx.clip(path);
    const fill = ctx.createLinearGradient(0, fillTop, 0, bottom);
    fill.addColorStop(0, rgba(color, 1));
    fill.addColorStop(1, rgba(pick(payload.palette, index + 2), 0.62));
    ctx.fillStyle = fill;
    ctx.fillRect(x - 86 * scale, fillTop, 172 * scale, bottom - fillTop + 4);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = payload.dark
      ? "rgba(255,255,255,.32)"
      : "rgba(255,255,255,.92)";
    ctx.lineWidth = 2;
    ctx.stroke(path);
    ctx.restore();

    ctx.fillStyle = payload.dark
      ? "rgba(7,20,39,.86)"
      : "rgba(255,255,255,.92)";
    ctx.strokeStyle = rgba(color, 0.24);
    ctx.lineWidth = 1.5;
    roundRect(ctx, x - 47, area.top + 10, 94, 36, 18, true, true);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.font = font(900, 20);
    ctx.fillText(`${share}%`, x, area.top + 35);
    ctx.font = font(800, 13);
    ctx.fillStyle = payload.mutedColor;
    ctx.fillText(label, x, bottom + 28);
    if (isHovered) {
      ctx.fillStyle = payload.textColor;
      ctx.font = font(900, 12);
      ctx.fillText(
        `${compactNumber(absolute)} of ${compactNumber(total)}`,
        x,
        bottom + 48,
      );
    }
  };

  drawPerson(
    centerX - width * 0.22,
    firstShare,
    first,
    pick(payload.palette, 0),
    String(payload.labels[0] ?? "Male"),
    0,
  );
  drawPerson(
    centerX + width * 0.22,
    secondShare,
    second,
    pick(payload.palette, 3),
    String(payload.labels[1] ?? "Female"),
    1,
  );
};

export const KPI_RENDERERS: Record<string, CanvasRenderer> = {
  batteryKpi,
  genderPercent,
  kpiTiles,
  npsGauge,
  thermoKpi,
};
