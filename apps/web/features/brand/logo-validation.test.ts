import { describe, expect, it } from "vitest";

import {
  BrandLogoValidationError,
  validateBrandLogo,
} from "@/features/brand/logo-validation";

function transparentPngBytes(colorType = 6): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  bytes[25] = colorType;
  return bytes;
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

describe("validateBrandLogo", () => {
  it("preserves the original transparent PNG bytes", async () => {
    const original = transparentPngBytes();
    const validated = await validateBrandLogo(
      new File([asArrayBuffer(original)], "identity.png", {
        type: "image/png",
      }),
    );

    expect(validated?.mimeType).toBe("image/png");
    expect(validated?.originalFilename).toBe("identity.png");
    expect(validated?.bytes).toEqual(original);
    expect(validated?.sha256).toHaveLength(64);
  });

  it("accepts safe transparent SVG and rejects active content", async () => {
    const safe = await validateBrandLogo(
      new File(
        [
          '<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g"/></defs><path fill="url(#g)" d="M0 0"/></svg>',
        ],
        "identity.svg",
        { type: "image/svg+xml" },
      ),
    );
    expect(safe?.mimeType).toBe("image/svg+xml");

    await expect(
      validateBrandLogo(
        new File(["<svg><script>alert(1)</script></svg>"], "unsafe.svg", {
          type: "image/svg+xml",
        }),
      ),
    ).rejects.toBeInstanceOf(BrandLogoValidationError);
    await expect(
      validateBrandLogo(
        new File(['<svg><image href="relative.png"/></svg>'], "external.svg", {
          type: "image/svg+xml",
        }),
      ),
    ).rejects.toBeInstanceOf(BrandLogoValidationError);
  });

  it("rejects opaque PNGs and mismatched extensions", async () => {
    await expect(
      validateBrandLogo(
        new File([asArrayBuffer(transparentPngBytes(2))], "opaque.png", {
          type: "image/png",
        }),
      ),
    ).rejects.toThrow("alpha transparency");
    await expect(
      validateBrandLogo(
        new File([asArrayBuffer(transparentPngBytes())], "wrong.svg", {
          type: "image/png",
        }),
      ),
    ).rejects.toThrow("extension matches");
  });
});
