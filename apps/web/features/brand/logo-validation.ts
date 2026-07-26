import { createHash } from "node:crypto";

import { MAX_BRAND_LOGO_BYTES } from "@/features/brand/schemas";
import type { ValidatedBrandLogo } from "@/features/brand/types";

const PNG_SIGNATURE = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export class BrandLogoValidationError extends Error {}

function hasPngSignature(bytes: Uint8Array): boolean {
  return PNG_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

function pngSupportsTransparency(bytes: Uint8Array): boolean {
  if (bytes.length < 33) return false;
  const colorType = bytes[25];
  if (colorType === 4 || colorType === 6) return true;

  const text = new TextDecoder("latin1").decode(bytes);
  return colorType === 3 && text.includes("tRNS");
}

function validateSvg(bytes: Uint8Array): void {
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new BrandLogoValidationError("The SVG must use valid UTF-8.");
  }

  if (!/^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(source)) {
    throw new BrandLogoValidationError("The file is not a valid SVG logo.");
  }

  const unsafePattern =
    /<!DOCTYPE|<!ENTITY|<script|<foreignObject|@import|\son[a-z]+\s*=|(?:href|src)\s*=\s*["']\s*(?!#)|url\s*\(\s*["']?\s*(?!#)/i;
  if (unsafePattern.test(source)) {
    throw new BrandLogoValidationError(
      "The SVG contains scripts, external resources, or unsafe markup.",
    );
  }
}

export async function validateBrandLogo(
  file: File | null,
): Promise<ValidatedBrandLogo | null> {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_BRAND_LOGO_BYTES) {
    throw new BrandLogoValidationError("Logo files must be 2 MB or smaller.");
  }

  const extension = file.name.toLowerCase().split(".").pop();
  const isPng = file.type === "image/png" && extension === "png";
  const isSvg = file.type === "image/svg+xml" && extension === "svg";
  if (!isPng && !isSvg) {
    throw new BrandLogoValidationError(
      "Upload a PNG or SVG whose extension matches its file type.",
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (isPng) {
    if (!hasPngSignature(bytes)) {
      throw new BrandLogoValidationError("The PNG signature is invalid.");
    }
    if (!pngSupportsTransparency(bytes)) {
      throw new BrandLogoValidationError(
        "The PNG must include an alpha transparency channel.",
      );
    }
  } else {
    validateSvg(bytes);
  }

  return {
    bytes,
    mimeType: isPng ? "image/png" : "image/svg+xml",
    originalFilename: file.name.replace(/[^\w.\- ()]/g, "_").slice(0, 255),
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}
