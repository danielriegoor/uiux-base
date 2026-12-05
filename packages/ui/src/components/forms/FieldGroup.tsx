import { useId, type AriaAttributes, type ReactNode } from "react";
import { cn } from "../../lib/cn";

type FieldControlProps = Pick<
  AriaAttributes,
  "aria-describedby" | "aria-invalid" | "aria-required"
> & { required?: boolean };

type GetControlProps = (existing?: FieldControlProps) => FieldControlProps & { id: string };

export type FieldGroupProps = {
  label: string;
  children?: ReactNode;
  /** Aplique o resultado de getControlProps no elemento de controle, inclusive dentro de wrappers. */
  renderControl?: (getControlProps: GetControlProps) => ReactNode;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
};

export function FieldGroup({
  children,
  className,
  error,
  hint,
  htmlFor,
  label,
  renderControl,
  required = false
}: FieldGroupProps) {
  const id = useId();
  const controlId = htmlFor ?? `${id}-control`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  const getControlProps: GetControlProps = (existing = {}) => {
    const controlRequired = existing.required ?? (required || undefined);
    const descriptionIds = new Set(
      [existing["aria-describedby"], hintId, errorId].join(" ").split(/\s+/).filter(Boolean)
    );

    return {
      ...existing,
      id: controlId,
      "aria-describedby": [...descriptionIds].join(" ") || undefined,
      "aria-invalid": existing["aria-invalid"] ?? (errorId ? true : undefined),
      "aria-required": existing["aria-required"] ?? controlRequired,
      required: controlRequired
    };
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <label
        className="text-sm font-medium text-[var(--ui-text-body)]"
        htmlFor={renderControl ? controlId : htmlFor}
      >
        {label}
        {required ? (
          <span aria-hidden={renderControl ? true : undefined} className="text-[var(--ui-danger-solid)]">
            {renderControl ? " *" : "*"}
          </span>
        ) : null}
      </label>
      {renderControl ? renderControl(getControlProps) : children}
      {hint ? (
        <p className="text-xs leading-5 text-[var(--ui-text-muted)]" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="text-xs leading-5 text-[var(--ui-danger-solid)]" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
