"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/charto";

interface SubmitButtonProps extends ComponentProps<typeof Button> {
  pendingLabel?: string;
}

export function SubmitButton({
  children,
  pendingLabel = "Working…",
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button {...props} loading={pending} type="submit">
      {pending ? pendingLabel : children}
    </Button>
  );
}
