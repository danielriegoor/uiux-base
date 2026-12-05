import { posix } from "node:path";
import ts from "typescript";

const sourceExtensions = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const all = "*";

function moduleDependencies(source) {
  const dependencies = [];
  let uncertain = false;
  let initializers = false;
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const bindings = statement.importClause?.namedBindings;
      const names = bindings && ts.isNamedImports(bindings) ? bindings.elements.map(
        (element) => (element.propertyName ?? element.name).text
      ) : [];
      if (statement.importClause?.name) names.push("default");
      dependencies.push({
        specifier: statement.moduleSpecifier.text,
        names: names.length && (!bindings || ts.isNamedImports(bindings)) ? names : all,
      });
      if (!statement.importClause) initializers = true;
    } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier) {
      const clause = statement.exportClause;
      let forwarded = all;
      if (clause) {
        forwarded = ts.isNamedExports(clause)
          ? clause.elements.map((element) => [(element.propertyName ?? element.name).text, element.name.text])
          : [[all, clause.name.text]];
      }
      dependencies.push({ specifier: statement.moduleSpecifier.text, names: all, forwarded });
    } else if (ts.isVariableStatement(statement)) {
      initializers ||= statement.declarationList.declarations.some(({ initializer }) =>
        initializer && !ts.isArrowFunction(initializer) &&
        !ts.isFunctionExpression(initializer) && !ts.isLiteralExpression(initializer)
      );
    } else if (
      !ts.isFunctionDeclaration(statement) && !ts.isTypeAliasDeclaration(statement) &&
      !ts.isInterfaceDeclaration(statement) &&
      !(ts.isExportDeclaration(statement) && !statement.moduleSpecifier)
    ) {
      initializers = true;
    }
  }
  function visit(node) {
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteralLike(node.argument.literal)) {
      dependencies.push({ specifier: node.argument.literal.text, names: all });
    }
    if (ts.isCallExpression(node)) {
      const expression = node.expression.getText(source);
      if (expression.startsWith("import.meta.glob")) uncertain = true;
      if (
        expression === "import" || expression === "require" ||
        /^vi\.(?:mock|doMock|importActual|importMock)$/.test(expression)
      ) {
        let target = node.arguments[0];
        if (target && ts.isCallExpression(target) && target.expression.kind === ts.SyntaxKind.ImportKeyword) {
          target = target.arguments[0];
        }
        if (target && ts.isStringLiteralLike(target)) {
          dependencies.push({ specifier: target.text, names: all });
        } else {
          uncertain = true;
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { dependencies, initializers, uncertain };
}

function isStaticPath(path) {
  return path.split("/").every((part) => /^[\w.-]+$/.test(part) && part !== "." && part !== "..");
}

function resolveImport(file, specifier, knownPaths, workspaceNames, resolveExport) {
  const [request] = specifier.split("?");
  let target;
  if (request.startsWith(".")) {
    target = posix.normalize(posix.join(posix.dirname(file), request));
  } else {
    const [workspaceName, folder] = [...workspaceNames].find(([name]) =>
      request === name || request.startsWith(`${name}/`)
    ) ?? [];
    if (!folder) {
      return { unresolved: /^(?:@\/|#|\/)/.test(request) };
    }
    if (request !== workspaceName) {
      const subpath = request.slice(workspaceName.length + 1);
      if (!isStaticPath(subpath)) return { unresolved: true };
      // CSS changes are handled as build inputs by the workspace planner.
      if (subpath.endsWith(".css")) return { unresolved: false };
      const exported = resolveExport(folder, subpath);
      return { target: exported, unresolved: exported === undefined };
    }
    target = `${folder}/src/index`;
  }
  const stem = target.replace(/\.[cm]?jsx?$/, "");
  const candidates = [
    target,
    ...sourceExtensions.map((extension) => `${stem}${extension}`),
    ...sourceExtensions.map((extension) => `${target}/index${extension}`),
  ];
  const resolved = candidates.find((candidate) => knownPaths.has(candidate));
  return { target: resolved, unresolved: !resolved };
}

function forward(relationship, symbols) {
  if (relationship.forwarded === all) return symbols;
  if (relationship.forwarded) {
    return relationship.forwarded
      .filter(([imported]) => imported === all || symbols === all || symbols.includes(imported))
      .map(([, exported]) => exported);
  }
  return relationship.names === all || symbols === all ||
    relationship.names.some((name) => symbols.includes(name)) ? all : [];
}

export function findAffectedTests({ paths, changedPaths, read, workspaceNames }) {
  const present = new Set(paths);
  const knownPaths = new Set([...paths, ...changedPaths]);
  const exportsByWorkspace = new Map();

  function resolveExport(folder, subpath) {
    if (!exportsByWorkspace.has(folder)) {
      exportsByWorkspace.set(folder, JSON.parse(read(`${folder}/package.json`)).exports);
    }
    const types = exportsByWorkspace.get(folder)?.[`./${subpath}`]?.types;
    const prefix = "./dist/";
    const suffix = ".d.ts";
    if (typeof types !== "string" || !types.startsWith(prefix) || !types.endsWith(suffix)) return;

    const stem = types.slice(prefix.length, -suffix.length);
    if (!isStaticPath(stem)) return;
    // Use the candidate sources only. A deleted or ambiguous entry cannot prove coverage.
    const sources = [`${folder}/src/${stem}.ts`, `${folder}/src/${stem}.tsx`].filter((path) => present.has(path));
    return sources.length === 1 ? sources[0] : undefined;
  }

  const inventory = paths.filter((path) => testFile.test(path));
  const reverse = new Map();
  const imports = [];
  const broad = new Set();
  let uncertain = false;
  for (const file of paths) {
    if (!sourceExtensions.includes(posix.extname(file))) continue;
    const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
    const parsed = moduleDependencies(source);
    if (parsed.initializers) broad.add(file);
    uncertain ||= parsed.uncertain || source.parseDiagnostics.length > 0;
    for (const request of parsed.dependencies) {
      const { target, unresolved } = resolveImport(file, request.specifier, knownPaths, workspaceNames, resolveExport);
      uncertain ||= unresolved;
      if (!target) continue;
      imports.push([file, target]);
      if (!reverse.has(target)) reverse.set(target, []);
      reverse.get(target).push({ ...request, file });
    }
  }

  const selected = new Map();
  const covered = new Set();
  function select(test, changed) {
    selected.set(test, changed);
    covered.add(changed);
  }
  for (const changed of changedPaths) {
    const visited = new Map();
    const pending = [[changed, all, false]];
    const stem = changed.replace(/\.[cm]?[jt]sx?$/, "");
    for (const test of inventory) {
      if (test === changed || test.replace(testFile, "") === stem) select(test, changed);
    }
    while (pending.length) {
      const [file, symbols, evaluateDependency] = pending.pop();
      const evaluation = evaluateDependency || broad.has(file);
      const previous = visited.get(file);
      const previousSymbols = previous?.symbols ?? [];
      if (previous?.evaluation || (!evaluation && (
        previousSymbols === all || (symbols !== all && symbols.every((symbol) => previousSymbols.includes(symbol)))
      ))) continue;
      visited.set(file, { evaluation, symbols: evaluation || symbols === all ? all : [...previousSymbols, ...symbols] });
      if (present.has(file) && testFile.test(file)) select(file, changed);
      for (const relationship of reverse.get(file) ?? []) {
        const forwarded = evaluation ? all : forward(relationship, symbols);
        if (forwarded.length) pending.push([relationship.file, forwarded, evaluation]);
      }
    }
  }
  return { inventory, selected, covered, broad, uncertain, imports };
}
