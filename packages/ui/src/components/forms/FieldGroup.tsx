import type { ReactNode } from "react";
import { FieldLayout, type FieldProps } from "./Field";

export type FieldGroupProps = {
  label: string;
  children?: ReactNode;
  /** Aplique o resultado de getControlProps no elemento de controle, inclusive dentro de wrappers. */
  renderControl?: FieldProps["renderControl"];
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
};

export function FieldGroup({ hint, ...props }: FieldGroupProps) {
  return <FieldLayout description={hint} feedbackAs="p" {...props} />;
}
