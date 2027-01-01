import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "destructive";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isPending?: boolean;
}

export interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
}

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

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

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isSelected?: boolean;
}

export interface SheetProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export interface ConfirmDialogProps {
  question: string;
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export interface ToggleProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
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
