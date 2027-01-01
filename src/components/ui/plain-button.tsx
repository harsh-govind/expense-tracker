"use client";

import { Button } from "@base-ui/react/button";

import type { PlainButtonProps } from "@/types/ui/ui.types";

export function PlainButton(props: PlainButtonProps) {
  return <Button {...props} />;
}
