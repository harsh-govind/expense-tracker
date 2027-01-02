import type { Button } from "@base-ui/react/button";
import type { Field } from "@base-ui/react/field";
import type { Input } from "@base-ui/react/input";
import type { ReactNode } from "react";

export interface PlainButtonProps extends Omit<Button.Props, "className"> {
  className?: string;
}

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "destructive";

export interface ButtonProps extends PlainButtonProps {
  variant?: ButtonVariant;
  isPending?: boolean;
}

export interface FieldProps {
  label: string;
  hint?: string;
  invalidMessage?: string;
  children: ReactNode;
}

export interface InputProps extends Omit<Input.Props, "className"> {
  className?: string;
}

export interface TextareaProps extends Omit<Field.Control.Props, "className"> {
  className?: string;
  rows?: number;
}

export interface Option<Value extends string> {
  value: Value;
  label: string;
}

export interface SelectProps<Value extends string> {
  options: readonly Option<Value>[];
  name?: string;
  value?: Value;
  defaultValue?: Value;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  "aria-label"?: string;
  onChange?: (value: Value) => void;
}

export interface SegmentedProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly Option<Value>[];
  onChange: (value: Value) => void;
}

export interface ChipProps {
  isSelected: boolean;
  onClick: () => void;
  children: ReactNode;
}

export interface RemovableChipProps {
  label: string;
  onRemove: () => void;
}

export interface SheetProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export interface ConfirmDialogProps {
  question: string;
  confirmLabel: string;
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export interface SwitchProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export interface DatePickerProps {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

export interface TimePickerProps {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
}

export interface CopyFieldProps {
  label: string;
  value: string;
}

export interface CardProps {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}
