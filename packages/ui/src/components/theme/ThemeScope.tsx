import { PortalHostProvider } from "uiux-base-app-kit";
import { useState, type CSSProperties, type HTMLAttributes } from "react";

type ThemeScopeStyle = CSSProperties & Partial<Record<`--${string}`, string | number>>;

export type ThemeScopeProps = Omit<HTMLAttributes<HTMLDivElement>, "style"> & {
  theme?: "light" | "dark";
  preset?: "legacy" | "modern";
  density?: "compact" | "comfortable";
  style?: ThemeScopeStyle;
};

export function ThemeScope({ children, density, preset, theme, ...props }: ThemeScopeProps) {
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);

  return (
    <div
      {...props}
      data-ui-scope=""
      data-ui-density={density}
      data-ui-preset={preset}
      data-ui-theme={theme}
    >
      <PortalHostProvider container={portalHost}>{children}</PortalHostProvider>
      <div className="contents" data-ui-portal-host="" ref={setPortalHost} />
    </div>
  );
}
