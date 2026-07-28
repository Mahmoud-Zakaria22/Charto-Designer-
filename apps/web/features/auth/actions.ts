"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  loginSchema,
  resetRequestSchema,
  updatePasswordSchema,
} from "@/features/auth/schemas";
import {
  authenticateWithPassword,
  changePassword,
  requestPasswordReset,
  type PasswordAuthClient,
} from "@/features/auth/services/auth-service";
import type { AuthActionState } from "@/features/auth/types";
import { AuthConfigurationError } from "@/lib/auth/config";
import {
  authenticateLocalDevelopmentUser,
  createLocalDevelopmentSession,
  isLocalDevelopmentAuthEnabled,
  isLoopbackHostHeader,
  LOCAL_DEVELOPMENT_SESSION_COOKIE,
  localDevelopmentSessionCookieOptions,
} from "@/lib/auth/local-development";
import { safeNextPath } from "@/lib/auth/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { webEnvironment } from "@/src/environment";

function fieldErrors(
  issues: Record<string, string[] | undefined>,
): AuthActionState["fieldErrors"] {
  return {
    confirmPassword: issues.confirmPassword?.[0],
    email: issues.email?.[0],
    password: issues.password?.[0],
  };
}

function configurationErrorState(): AuthActionState {
  return {
    message:
      "Authentication is not configured for this environment. Contact your administrator.",
    status: "error",
  };
}

async function isLocalProviderRequest(): Promise<boolean> {
  if (!isLocalDevelopmentAuthEnabled()) return false;
  return isLoopbackHostHeader((await headers()).get("host"));
}

export async function loginAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error.flatten().fieldErrors),
      message: "Check the highlighted fields and try again.",
      status: "error",
    };
  }

  if (await isLocalProviderRequest()) {
    const identity = await authenticateLocalDevelopmentUser(
      parsed.data.email,
      parsed.data.password,
    );
    if (!identity) {
      return {
        message: "Email or password is incorrect.",
        status: "error",
      };
    }

    const token = await createLocalDevelopmentSession(identity);
    if (!token) return configurationErrorState();
    const cookieStore = await cookies();
    cookieStore.set(
      LOCAL_DEVELOPMENT_SESSION_COOKIE,
      token,
      localDevelopmentSessionCookieOptions(),
    );
    redirect(safeNextPath(formData.get("next")?.toString()));
  }

  try {
    const client =
      (await createSupabaseServerClient()) as unknown as PasswordAuthClient;
    const authenticated = await authenticateWithPassword(client, parsed.data);

    if (!authenticated) {
      return {
        message: "Email or password is incorrect.",
        status: "error",
      };
    }
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return configurationErrorState();
    }

    return {
      message: "Sign in is temporarily unavailable. Please try again.",
      status: "error",
    };
  }

  redirect(safeNextPath(formData.get("next")?.toString()));
}

export async function resetPasswordAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetRequestSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error.flatten().fieldErrors),
      message: "Enter the email address connected to your account.",
      status: "error",
    };
  }

  if (await isLocalProviderRequest()) {
    return {
      message:
        "Local account passwords are managed in this PC's private credential file.",
      status: "success",
    };
  }

  try {
    const client =
      (await createSupabaseServerClient()) as unknown as PasswordAuthClient;
    const sent = await requestPasswordReset(
      client,
      parsed.data,
      `${webEnvironment.NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password/update`,
    );

    if (!sent) {
      return {
        message: "We could not send the reset email. Please try again shortly.",
        status: "error",
      };
    }
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return configurationErrorState();
    }

    return {
      message: "Password recovery is temporarily unavailable.",
      status: "error",
    };
  }

  return {
    message:
      "If an account exists for that email, a secure reset link is on its way.",
    status: "success",
  };
}

export async function updatePasswordAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = updatePasswordSchema.safeParse({
    confirmPassword: formData.get("confirmPassword"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: fieldErrors(parsed.error.flatten().fieldErrors),
      message: "Your new password does not meet the security requirements.",
      status: "error",
    };
  }

  try {
    const client =
      (await createSupabaseServerClient()) as unknown as PasswordAuthClient;
    const changed = await changePassword(client, parsed.data);

    if (!changed) {
      return {
        message: "This recovery session has expired. Request a new reset link.",
        status: "error",
      };
    }

    await client.auth.signOut();
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return configurationErrorState();
    }

    return {
      message: "Your password could not be updated. Request a new reset link.",
      status: "error",
    };
  }

  redirect("/login?reset=complete");
}

export async function signOutAction() {
  if (await isLocalProviderRequest()) {
    const cookieStore = await cookies();
    cookieStore.delete(LOCAL_DEVELOPMENT_SESSION_COOKIE);
    redirect("/login");
  }

  try {
    const client = await createSupabaseServerClient();
    await client.auth.signOut();
  } finally {
    redirect("/login");
  }
}
