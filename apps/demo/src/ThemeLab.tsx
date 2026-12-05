import { useState } from "react";
import {
  Button, Card, CardBody, CardDescription, CardFooter, CardHeader, CardMedia,
  CardTitle, Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  Input, MediaFrame, ThemeScope, type ThemeScopeProps
} from "uiux-base";

const illustration = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#dcefe8"/><circle cx="200" cy="120" r="76" fill="#286e57"/><rect x="173" y="52" width="54" height="136" rx="18" fill="#fff"/></svg>')}`;

const lightBrand: ThemeScopeProps["style"] = {
  "--ui-surface-panel": "#ffffff", "--ui-surface-canvas": "#f2f7f4",
  "--ui-text-strong": "#17392b", "--ui-text-body": "#294b3b",
  "--ui-text-muted": "#46574d", "--ui-text-subtle": "#46574d",
  "--ui-ring": "#087c5f", "--ui-border-strong": "#64766c",
  "--ui-accent-solid": "#065f46", "--ui-accent-hover": "#064e3b",
  "--ui-on-accent": "#ffffff", "--ui-radius-surface": "18px"
};
const darkBrand: ThemeScopeProps["style"] = {
  "--ui-surface-panel": "#1e1a2b", "--ui-surface-canvas": "#161221",
  "--ui-text-strong": "#f7f1ff", "--ui-text-body": "#e4d8f0",
  "--ui-text-muted": "#c6b9d8", "--ui-text-subtle": "#c6b9d8",
  "--ui-ring": "#d3aefa", "--ui-border-strong": "#aa91be",
  "--ui-accent-solid": "#e1c8f9", "--ui-accent-hover": "#d3aefa",
  "--ui-on-accent": "#261333", "--ui-radius-surface": "26px"
};
const darkBrandA: ThemeScopeProps["style"] = {
  "--ui-surface-panel": "#132b23", "--ui-surface-canvas": "#0e211a",
  "--ui-text-strong": "#f0faf5", "--ui-text-body": "#d8ede3",
  "--ui-text-muted": "#b4ccbf", "--ui-text-subtle": "#b4ccbf",
  "--ui-ring": "#a6e3c1", "--ui-border-strong": "#8ba99a",
  "--ui-accent-solid": "#a6e3c1", "--ui-accent-hover": "#c4f0d9",
  "--ui-on-accent": "#10261b", "--ui-radius-surface": "18px"
};
const lightBrandB: ThemeScopeProps["style"] = {
  "--ui-surface-panel": "#fbf8ff", "--ui-surface-canvas": "#f1ebf8",
  "--ui-text-strong": "#281438", "--ui-text-body": "#4c365e",
  "--ui-text-muted": "#63506f", "--ui-text-subtle": "#63506f",
  "--ui-ring": "#74439a", "--ui-border-strong": "#836395",
  "--ui-accent-solid": "#653585", "--ui-accent-hover": "#51296d",
  "--ui-on-accent": "#ffffff", "--ui-radius-surface": "26px"
};

type BrandProps = {
  name: "Marca A" | "Marca B";
  theme: "light" | "dark";
  onThemeChange: () => void;
  density: "compact" | "comfortable";
  onDensityChange?: () => void;
};

function Brand({ name, theme, onThemeChange, density, onDensityChange }: BrandProps) {
  const suffix = name === "Marca A" ? "A" : "B";
  const palette = name === "Marca A"
    ? theme === "light" ? lightBrand : darkBrandA
    : theme === "light" ? lightBrandB : darkBrand;
  return (
    <ThemeScope density={density} preset="modern" style={palette} theme={theme}>
      <section aria-label={name} className="min-w-0 rounded-lg bg-[var(--ui-surface-canvas)] p-3">
        <Card>
          <CardHeader>
            <CardTitle>{name}</CardTitle>
            <CardDescription>Mesmos componentes, identidade e densidade controladas pelo consumidor.</CardDescription>
          </CardHeader>
          <CardMedia>
            <MediaFrame alt={`Ilustração geométrica da ${name}`} dimensions={{ width: 400, height: 240 }} fit={suffix === "A" ? "contain" : "cover"} ratio={16 / 9} src={illustration} />
          </CardMedia>
          <CardBody className="grid gap-3">
            <h3 className="m-0 text-base font-semibold">Um título longo deve continuar legível e preservar espaço para conteúdo e ações</h3>
            <Input aria-label={`Nome do registro ${suffix}`} placeholder="Nome do registro" />
            <Button onClick={onThemeChange}>Alternar tema da marca {suffix}</Button>
            {onDensityChange ? <Button onClick={onDensityChange} variant="outline">Alternar densidade da marca {suffix}</Button> : null}
          </CardBody>
          <CardFooter>
            <Dialog>
              <DialogTrigger asChild><Button>Abrir diálogo da marca {suffix}</Button></DialogTrigger>
              <DialogContent>
                <DialogTitle>Diálogo da marca {suffix}</DialogTitle>
                <DialogDescription>O portal herda a marca que abriu o diálogo.</DialogDescription>
                <Input aria-label={`Campo no diálogo ${suffix}`} />
                <Button onClick={onThemeChange}>Alternar tema no diálogo {suffix}</Button>
              </DialogContent>
            </Dialog>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline">Menu da marca {suffix}</Button></DropdownMenuTrigger>
              <DropdownMenuContent><DropdownMenuItem>Detalhes da marca {suffix}</DropdownMenuItem></DropdownMenuContent>
            </DropdownMenu>
          </CardFooter>
        </Card>
      </section>
    </ThemeScope>
  );
}

export function ThemeLab() {
  const [themeA, setThemeA] = useState<"light" | "dark">("light");
  const [themeB, setThemeB] = useState<"light" | "dark">("dark");
  const [densityA, setDensityA] = useState<"compact" | "comfortable">("comfortable");
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <Brand density={densityA} name="Marca A" onDensityChange={() => setDensityA((current) => current === "compact" ? "comfortable" : "compact")} onThemeChange={() => setThemeA((current) => current === "light" ? "dark" : "light")} theme={themeA} />
      <Brand density="comfortable" name="Marca B" onThemeChange={() => setThemeB((current) => current === "light" ? "dark" : "light")} theme={themeB} />
    </div>
  );
}
