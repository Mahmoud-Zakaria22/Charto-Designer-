"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  BrandLogoValidationError,
  validateBrandLogo,
} from "@/features/brand/logo-validation";
import { PostgresBrandRepository } from "@/features/brand/repositories/postgres-brand-repository";
import { brandPackFormSchema } from "@/features/brand/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

export interface SaveBrandPackState {
  message: string;
  savedVersion?: number;
  status: "error" | "idle" | "success";
}

export const INITIAL_SAVE_BRAND_PACK_STATE: SaveBrandPackState = {
  message: "",
  status: "idle",
};

export async function saveBrandPackAction(
  _previousState: SaveBrandPackState,
  formData: FormData,
): Promise<SaveBrandPackState> {
  const parsed = brandPackFormSchema.safeParse({
    bodyFont: formData.get("bodyFont"),
    headingFont: formData.get("headingFont"),
    lockBrandColors: formData.get("lockBrandColors"),
    logoPlacement: formData.get("logoPlacement"),
    name: formData.get("name"),
    palette: formData.getAll("palette"),
    preset: formData.get("preset"),
    projectId: formData.get("projectId"),
    showGrid: formData.get("showGrid"),
    showLabels: formData.get("showLabels"),
    showLegend: formData.get("showLegend"),
  });
  if (!parsed.success) {
    return {
      message: "Check the Brand Pack fields and use six valid HEX colors.",
      status: "error",
    };
  }

  const rawLogo = formData.get("logo");
  let logo = null;
  try {
    logo = await validateBrandLogo(rawLogo instanceof File ? rawLogo : null);
  } catch (error) {
    return {
      message:
        error instanceof BrandLogoValidationError
          ? error.message
          : "The logo could not be validated.",
      status: "error",
    };
  }

  const identity = await getOptionalIdentity();
  if (!identity) {
    redirect(`/login?next=/projects/${parsed.data.projectId}/brand`);
  }

  const repository = new PostgresBrandRepository(getDatabaseClient());
  const saved = await repository.saveVersion(identity, parsed.data.projectId, {
    chartDefaults: {
      lockBrandColors: parsed.data.lockBrandColors,
      preset: parsed.data.preset,
      showGrid: parsed.data.showGrid,
      showLabels: parsed.data.showLabels,
      showLegend: parsed.data.showLegend,
    },
    logo,
    logoPlacement: parsed.data.logoPlacement,
    name: parsed.data.name,
    palette: parsed.data.palette,
    typography: {
      bodyFont: parsed.data.bodyFont,
      headingFont: parsed.data.headingFont,
    },
  });
  if (!saved) {
    return {
      message: "This project is not available for Brand Pack editing.",
      status: "error",
    };
  }

  revalidatePath(`/projects/${parsed.data.projectId}`);
  revalidatePath(`/projects/${parsed.data.projectId}/brand`);
  revalidatePath("/workspace");

  return {
    message: `Brand Pack version ${saved.version} is saved and ready to reuse.`,
    savedVersion: saved.version,
    status: "success",
  };
}
