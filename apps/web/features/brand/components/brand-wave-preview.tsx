"use client";

import { useEffect, useRef } from "react";

import styles from "./brand-editor.module.css";

interface BrandWavePreviewProps {
  colors: readonly string[];
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const expanded =
    normalized.length === 3
      ? normalized
          .split("")
          .map((character) => `${character}${character}`)
          .join("")
      : normalized;

  return {
    b: Number.parseInt(expanded.slice(4, 6), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    r: Number.parseInt(expanded.slice(0, 2), 16),
  };
}

export function BrandWavePreview({ colors }: BrandWavePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (
      !canvas ||
      !stage ||
      typeof window.CanvasRenderingContext2D === "undefined"
    ) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) return;
    const canvasElement: HTMLCanvasElement = canvas;
    const drawingContext: CanvasRenderingContext2D = context;
    const stageElement: HTMLDivElement = stage;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const waveColors = colors.length ? [...colors] : ["#014B63"];
    let animationFrame = 0;
    let devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    let height = 0;
    let pointerX = 0.5;
    let pointerY = 0.45;
    let targetX = 0.5;
    let targetY = 0.45;
    let time = 0;
    let width = 0;

    function drawBand(index: number, total: number, frameTime: number) {
      const color = hexToRgb(waveColors[index % waveColors.length]!);
      const fraction = index / Math.max(1, total - 1);
      const center =
        height * (0.18 + fraction * 0.64) + (pointerY - 0.45) * height * 0.25;
      const amplitude =
        height * (0.05 + 0.05 * Math.sin(frameTime * 0.6 + index));
      const phase = frameTime * (0.7 + index * 0.18) + index * 1.7;
      const segments = 22;

      drawingContext.beginPath();
      drawingContext.moveTo(0, height);
      for (let segment = 0; segment <= segments; segment += 1) {
        const x = (segment / segments) * width;
        const normalizedX = segment / segments;
        const distance = Math.abs(normalizedX - pointerX);
        const bulge =
          Math.exp(-(distance * distance) * 16) *
          height *
          0.12 *
          (1.1 - fraction);
        const y =
          center +
          Math.sin(phase + normalizedX * 6.2) * amplitude +
          Math.sin(phase * 0.6 + normalizedX * 3.1) * amplitude * 0.5 -
          bulge;
        drawingContext.lineTo(x, y);
      }
      drawingContext.lineTo(width, height);
      drawingContext.closePath();

      const gradient = drawingContext.createLinearGradient(
        0,
        center - amplitude,
        0,
        height,
      );
      gradient.addColorStop(0, `rgba(${color.r},${color.g},${color.b},0.92)`);
      gradient.addColorStop(1, `rgba(${color.r},${color.g},${color.b},0.42)`);
      drawingContext.fillStyle = gradient;
      drawingContext.globalCompositeOperation = "source-over";
      drawingContext.fill();
    }

    function paint() {
      drawingContext.clearRect(0, 0, width, height);
      waveColors.forEach((_, index) =>
        drawBand(index, waveColors.length, time),
      );

      const sheen = drawingContext.createLinearGradient(0, 0, 0, height * 0.5);
      sheen.addColorStop(0, "rgba(255,255,255,0.28)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      drawingContext.fillStyle = sheen;
      drawingContext.fillRect(0, 0, width, height * 0.5);
    }

    function renderStatic() {
      if (width < 2 || height < 2) return;
      pointerX = 0.5;
      pointerY = 0.45;
      time = 1.2;
      paint();
    }

    function resize() {
      const bounds = stageElement.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvasElement.width = Math.max(1, Math.round(width * devicePixelRatio));
      canvasElement.height = Math.max(1, Math.round(height * devicePixelRatio));
      drawingContext.setTransform(
        devicePixelRatio,
        0,
        0,
        devicePixelRatio,
        0,
        0,
      );
      if (reduceMotion) renderStatic();
    }

    function handlePointerMove(event: PointerEvent) {
      const bounds = stageElement.getBoundingClientRect();
      targetX = (event.clientX - bounds.left) / bounds.width;
      targetY = (event.clientY - bounds.top) / bounds.height;
      stageElement.style.setProperty(
        "--wave-pointer-x",
        `${(targetX * 100).toFixed(1)}%`,
      );
      stageElement.style.setProperty(
        "--wave-pointer-y",
        `${(targetY * 100).toFixed(1)}%`,
      );
    }

    function handlePointerLeave() {
      targetX = 0.5;
      targetY = 0.45;
      stageElement.style.setProperty("--wave-pointer-x", "50%");
      stageElement.style.setProperty("--wave-pointer-y", "45%");
    }

    function frame() {
      pointerX += (targetX - pointerX) * 0.08;
      pointerY += (targetY - pointerY) * 0.08;
      time += 0.016;
      if (width >= 2 && height >= 2) paint();
      animationFrame = window.requestAnimationFrame(frame);
    }

    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    resizeObserver?.observe(stageElement);
    if (!resizeObserver) window.addEventListener("resize", resize);
    stageElement.addEventListener("pointerleave", handlePointerLeave);
    stageElement.addEventListener("pointermove", handlePointerMove);
    resize();

    if (reduceMotion) renderStatic();
    else animationFrame = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener("resize", resize);
      stageElement.removeEventListener("pointerleave", handlePointerLeave);
      stageElement.removeEventListener("pointermove", handlePointerMove);
    };
  }, [colors]);

  const primaryCode = (colors[0] ?? "#014B63")
    .replace("#", "")
    .slice(0, 2)
    .toUpperCase();

  return (
    <section
      aria-label="Interactive brand color waves"
      className={styles.waveStage}
      ref={stageRef}
      role="img"
      tabIndex={0}
    >
      <canvas aria-hidden="true" ref={canvasRef} />
      <div aria-hidden="true" className={styles.waveGlow} />
      <div className={`${styles.waveMetric} ${styles.waveMetricPrimary}`}>
        <strong>{primaryCode}</strong>
        <span>Primary</span>
      </div>
      <div className={`${styles.waveMetric} ${styles.waveMetricCount}`}>
        <strong>{colors.length}</strong>
        <span>Colors</span>
      </div>
      <div className={`${styles.waveMetric} ${styles.waveMetricLive}`}>
        <strong>Live</strong>
        <span>Palette</span>
      </div>
      <div className={styles.waveCaption}>
        <strong>Live palette</strong>
        <span>Move your cursor to ripple the colors</span>
      </div>
    </section>
  );
}
