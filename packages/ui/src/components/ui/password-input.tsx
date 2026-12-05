import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useId, useState } from "react";
import { cn } from "../../lib/cn";
import { Button } from "./button";
import { Input, type InputProps } from "./input";

export type PasswordInputProps = Omit<InputProps, "type"> & {
  showLabel?: string;
  hideLabel?: string;
};

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({
    className,
    disabled,
    hideLabel = "Ocultar senha",
    id,
    showLabel = "Mostrar senha",
    ...props
  }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;

    return (
      <div className="relative min-w-0">
        <Input
          autoCapitalize="none"
          className={cn("pr-[calc(max(44px,var(--ui-size-control,2.75rem))_+_0.5rem)]", className)}
          spellCheck={false}
          {...props}
          disabled={disabled}
          id={inputId}
          ref={ref}
          type={visible ? "text" : "password"}
        />
        <Button
          aria-controls={inputId}
          aria-label={visible ? hideLabel : showLabel}
          className="absolute inset-y-0 right-0 my-auto min-h-[44px] min-w-[44px]"
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Icon aria-hidden="true" size={18} />
        </Button>
      </div>
    );
  }
);

PasswordInput.displayName = "PasswordInput";
