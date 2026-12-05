import { useState, type ReactNode } from "react";
import { Container, Field, ThemeScope, type ThemeScopeProps } from "uiux-base";

type Preset = "legacy" | "modern";
type Identity = "neutral" | "a" | "b";

const identities: Record<Identity, Pick<ThemeScopeProps, "theme" | "style">> = {
  neutral: {},
  a: {
    theme: "light",
    style: {
      "--ui-surface-canvas": "#F4FAF8",
      "--ui-surface-panel": "#F0FAF8",
      "--ui-surface-muted": "#E1F1EF",
      "--ui-text-muted": "#5B6B82",
      "--ui-accent-solid": "#065F46",
      "--ui-accent-hover": "#134E4A",
      "--ui-on-accent": "#FFFFFF",
      "--ui-ring": "#087C5F"
    }
  },
  b: {
    theme: "dark",
    style: {
      "--ui-surface-canvas": "#181525",
      "--ui-surface-panel": "#1E1A2B",
      "--ui-surface-muted": "#2C2438",
      "--ui-text-muted": "#A9B9CE",
      "--ui-accent-solid": "#E1C8F9",
      "--ui-accent-hover": "#E9D4FD",
      "--ui-on-accent": "#261333",
      "--ui-ring": "#D3AEFA"
    }
  }
};

const selectClasses = "h-11 min-w-0 max-w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]";
export const recipeLinkClass = "inline-flex min-h-11 max-w-full items-center wrap-anywhere text-sm font-medium text-[var(--ui-text-body)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]";

export function RecipeAppearance({ children }: { children: ReactNode }) {
  const [preset, setPreset] = useState<Preset>("modern");
  const [identity, setIdentity] = useState<Identity>("neutral");

  return (
    <ThemeScope className="min-w-0 rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-canvas)] text-[var(--ui-text-body)]" preset={preset} {...identities[identity]}>
      <Container className="grid min-w-0 gap-4 py-4">
        <div aria-label="Aparência da receita" className="flex min-w-0 flex-wrap gap-3 border-b border-[var(--ui-border-default)] pb-3" role="group">
          <Field label="Preset visual" renderControl={(props) => (
            <select {...props()} className={selectClasses} onChange={(event) => setPreset(event.currentTarget.value as Preset)} value={preset}>
              <option value="legacy">Legado</option>
              <option value="modern">Moderno</option>
            </select>
          )} />
          <Field label="Identidade de amostra" renderControl={(props) => (
            <select {...props()} className={selectClasses} onChange={(event) => setIdentity(event.currentTarget.value as Identity)} value={identity}>
              <option value="neutral">Neutra</option>
              <option value="a">Marca A</option>
              <option value="b">Marca B</option>
            </select>
          )} />
        </div>
        {children}
      </Container>
    </ThemeScope>
  );
}
