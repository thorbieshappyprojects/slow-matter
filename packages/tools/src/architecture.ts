import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const packages = readdirSync(join(root, 'packages')).filter((name) =>
  ts.sys.fileExists(join(root, 'packages', name, 'package.json')),
);

const dependencies: Record<string, string[]> = {
  content: [],
  core: ['content'],
  app: ['core', 'content'],
  site: ['content'],
  feedback: [],
  tools: ['core', 'content'],
};
const options = { moduleResolution: ts.ModuleResolutionKind.Bundler, resolveJsonModule: true };
const cache = ts.createModuleResolutionCache(root, (path) => path, options);

export function target(from: string, specifier: string): string | undefined {
  const name = specifier.split('?')[0] ?? specifier;
  const path = ts.resolveModuleName(name, join(root, from), options, ts.sys, cache).resolvedModule
    ?.resolvedFileName;
  if (path) return relative(root, realpathSync(path));
  if (name.startsWith('.')) return relative(root, resolve(root, dirname(from), name));
  return undefined;
}

export function allowed(from: string, to: string): boolean {
  const owner = from.split('/')[1] ?? '';
  const [, dest] = to.split('/');
  if (!to.startsWith('packages/')) return true;
  if (!dest || owner === dest) return true;
  // The standalone server ships only this dependency-free contract to the client.
  if (owner === 'app' && to === 'packages/feedback/src/scoreName.ts') return true;
  return dependencies[owner]?.includes(dest) === true && to === `packages/${dest}/src/index.ts`;
}

export function inspectSources() {
  const violations: string[] = [];
  const graph = new Map<string, Set<string>>();
  for (const name of packages) {
    const dir = join(root, 'packages', name, 'src');
    for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(file) || /\.(test|fixtures|d)\.tsx?$/.test(file)) continue;
      const path = join(dir, file);
      const from = relative(root, path);
      const edges = new Set<string>();
      graph.set(from, edges);
      const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest);
      function check(node: ts.Node) {
        let ref: ts.Node | undefined;
        let runtime = true;
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
          ref = node.moduleSpecifier;
          runtime = ts.isImportDeclaration(node)
            ? node.importClause?.phaseModifier !== ts.SyntaxKind.TypeKeyword
            : !node.isTypeOnly;
        } else if (
          ts.isCallExpression(node) &&
          (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
            (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
        ) {
          ref = node.arguments[0];
        } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
          ref = node.argument.literal;
          runtime = false;
        }
        if (ref && ts.isStringLiteralLike(ref)) {
          const to = target(from, ref.text);
          if (to && !allowed(from, to)) violations.push(from + ' → ' + to);
          if (runtime && to?.startsWith('packages/')) edges.add(to);
        }
        ts.forEachChild(node, check);
      }
      check(source);
    }
  }
  return { violations, graph };
}

/** Return a concrete import path for each back edge. Type-only imports never run. */
export function cycles(graph: Map<string, Set<string>>): string[] {
  const seen = new Set<string>();
  const path: string[] = [];
  const found: string[] = [];
  function visit(file: string) {
    const start = path.indexOf(file);
    if (start >= 0) found.push([...path.slice(start), file].join(' → '));
    if (seen.has(file)) return;
    seen.add(file);
    path.push(file);
    for (const dep of graph.get(file) ?? []) visit(dep);
    path.pop();
  }
  for (const file of graph.keys()) visit(file);
  return found;
}
