import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/button";

export type SubmitBarProps = {
  submitLabel?: string;
  /** Usar este rótulo sem onCancel é legado e mantém um botão sem ação própria. */
  cancelLabel?: string;
  onCancel?: () => void;
  extraActions?: ReactNode;
  isSubmitting?: boolean;
  className?: string;
};

export function SubmitBar({
  cancelLabel,
  className,
  extraActions,
  isSubmitting = false,
  onCancel,
  submitLabel = "Salvar"
}: SubmitBarProps) {
  const cancelText = cancelLabel ?? (onCancel ? "Cancelar" : undefined);

  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 border-t border-[var(--ui-border-default)] pt-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div>{extraActions}</div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        {cancelText ? (
          <Button onClick={onCancel} type="button" variant="outline">
            {cancelText}
          </Button>
        ) : null}
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </div>
  );
}
