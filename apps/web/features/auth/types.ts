export interface AuthActionState {
  fieldErrors?: Partial<
    Record<"confirmPassword" | "email" | "password", string>
  >;
  message?: string;
  status: "idle" | "error" | "success";
}

export const initialAuthActionState: AuthActionState = { status: "idle" };
