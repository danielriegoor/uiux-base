import {
  useId,
  type AriaAttributes,
  type HTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode
} from "react";
import { cn } from "../../lib/cn";

type FieldControlProps = Pick<
  AriaAttributes,
  "aria-describedby" | "aria-invalid" | "aria-required" | "aria-disabled" | "aria-busy"
> & { required?: boolean; disabled?: boolean };

type GetControlProps = (existing?: FieldControlProps) => FieldControlProps & { id: string };

export type FieldProps = {
  label: ReactNode;
  children?: ReactNode;
  renderControl?: (getControlProps: GetControlProps) => ReactNode;
  htmlFor?: string;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  pending?: boolean;
  pendingMessage?: ReactNode;
  className?: string;
};

export function FieldLabel({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-sm font-medium text-[var(--ui-text-body)]", className)} {...props} />;
}

type FieldFeedbackProps = HTMLAttributes<HTMLElement> & { as?: "div" | "p" };

export function FieldDescription({ as: Element = "div", className, ...props }: FieldFeedbackProps) {
  return <Element className={cn("text-xs leading-5 text-[var(--ui-text-muted)]", className)} {...props} />;
}

export function FieldError({ as: Element = "div", className, ...props }: FieldFeedbackProps) {
  return <Element className={cn("text-xs leading-5 text-[var(--ui-danger-solid)]", className)} role="alert" {...props} />;
}

function hasContent(content: ReactNode) {
  return Boolean(content) || content === 0;
}

export function FieldLayout({
  children,
  className,
  description,
  disabled = false,
  error,
  feedbackAs,
  htmlFor,
  invalid,
  label,
  pending = false,
  pendingMessage = "Processando…",
  renderControl,
  required = false
}: FieldProps & { feedbackAs?: FieldFeedbackProps["as"] }) {
  const id = useId();
  const controlId = htmlFor ?? `${id}-control`;
  const descriptionId = hasContent(description) ? `${id}-hint` : undefined;
  const errorId = hasContent(error) ? `${id}-error` : undefined;
  const pendingId = pending && hasContent(pendingMessage) ? `${id}-pending` : undefined;

  const getControlProps: GetControlProps = (existing = {}) => {
    const controlRequired = existing.required ?? (required || undefined);
    const controlDisabled = existing.disabled ?? (disabled || undefined);
    const descriptionIds = new Set(
      [existing["aria-describedby"], descriptionId, errorId, pendingId].join(" ").split(/\s+/).filter(Boolean)
    );

    return {
      ...existing,
      id: controlId,
      "aria-describedby": [...descriptionIds].join(" ") || undefined,
      "aria-invalid": existing["aria-invalid"] ?? invalid ?? (errorId ? true : undefined),
      "aria-required": existing["aria-required"] ?? controlRequired,
      "aria-disabled": existing["aria-disabled"] ?? controlDisabled,
      "aria-busy": existing["aria-busy"] ?? (pending || undefined),
      required: controlRequired,
      disabled: controlDisabled
    };
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <FieldLabel htmlFor={renderControl ? controlId : htmlFor}>
        {label}
        {required ? (
          <span aria-hidden={renderControl ? true : undefined} className="text-[var(--ui-danger-solid)]">
            {renderControl ? " *" : "*"}
          </span>
        ) : null}
      </FieldLabel>
      {renderControl ? renderControl(getControlProps) : children}
      {descriptionId ? <FieldDescription as={feedbackAs} id={descriptionId}>{description}</FieldDescription> : null}
      {errorId ? <FieldError as={feedbackAs} id={errorId}>{error}</FieldError> : null}
      {pendingId ? <FieldDescription as={feedbackAs} id={pendingId} role="status">{pendingMessage}</FieldDescription> : null}
    </div>
  );
}

export function Field(props: FieldProps) {
  return <FieldLayout {...props} />;
}
