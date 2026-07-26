import type {
  LoginValues,
  ResetRequestValues,
  UpdatePasswordValues,
} from "@/features/auth/schemas";

interface AuthResponse {
  error: { message: string } | null;
}

export interface PasswordAuthClient {
  auth: {
    resetPasswordForEmail(
      email: string,
      options: { redirectTo: string },
    ): Promise<AuthResponse>;
    signInWithPassword(values: LoginValues): Promise<AuthResponse>;
    signOut(): Promise<AuthResponse>;
    updateUser(values: { password: string }): Promise<AuthResponse>;
  };
}

export async function authenticateWithPassword(
  client: PasswordAuthClient,
  values: LoginValues,
): Promise<boolean> {
  const { error } = await client.auth.signInWithPassword(values);
  return !error;
}

export async function requestPasswordReset(
  client: PasswordAuthClient,
  values: ResetRequestValues,
  redirectTo: string,
): Promise<boolean> {
  const { error } = await client.auth.resetPasswordForEmail(values.email, {
    redirectTo,
  });
  return !error;
}

export async function changePassword(
  client: PasswordAuthClient,
  values: UpdatePasswordValues,
): Promise<boolean> {
  const { error } = await client.auth.updateUser({
    password: values.password,
  });
  return !error;
}
