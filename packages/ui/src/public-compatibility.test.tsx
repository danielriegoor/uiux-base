import { describe, expect, it } from "vitest";
import * as api from "./index";
import type { DataTableProps, FieldGroupProps, KpiCardProps, SpacingTokens, ThemeTokens } from "./index";
import { legacyExports, legacySpacing, legacyTheme } from "./test-fixtures/legacy-0.2";

// O compilador deve aceitar valores publicados antes das novas escalas funcionais.
const oldTheme: ThemeTokens = legacyTheme;
const oldSpacing: SpacingTokens = legacySpacing;
const oldField: FieldGroupProps = { label: "Nome", htmlFor: "name", children: "Conteúdo" };
const oldKpi: KpiCardProps = { label: "Registros", value: 42, trend: "Alta" };
const oldTable: DataTableProps<{ name: string }> = { columns: [{ accessorKey: "name" }], data: [{ name: "Registro local" }], tableLabel: "Registros" };

describe("compatibilidade pública", () => {
  it("preserva os 83 exports runtime e os contratos de tokens/props da 0.2.0", () => {
    for (const name of legacyExports) expect(api).toHaveProperty(name);
    expect(oldTheme.shared.space.component).toEqual(oldSpacing.component);
    expect(oldTheme.shared.radius).toEqual(oldSpacing.radius);
    expect(oldField.label).toBe("Nome");
    expect(oldKpi.value).toBe(42);
    expect(oldTable.getRowId).toBeUndefined();
  });

  it("oferece as novas superfícies e o escopo pelo entrypoint público", () => {
    for (const name of ["Card", "CardHeader", "CardTitle", "CardBody", "CardFooter", "CardMedia", "CardLink", "CardButton", "MediaFrame", "ThemeScope", "componentTokens"]) {
      expect(api).toHaveProperty(name);
    }
  });

  it("exporta formulários acessíveis sem exigir adapters no core", () => {
    for (const name of ["Field", "FieldLabel", "FieldDescription", "FieldError", "PasswordInput"]) {
      expect(api).toHaveProperty(name);
    }
  });

  it("exporta os padrões de coleções controladas", () => {
    for (const name of ["PageHeader", "CollectionToolbar"]) expect(api).toHaveProperty(name);
  });
});
