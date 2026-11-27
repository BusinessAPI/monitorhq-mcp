// Refuses to publish while the monitorhq dependency points anywhere but the npm registry.
import { readFileSync } from 'node:fs';

const BAD_PREFIXES = ['file:', 'link:', 'portal:', '../', './', '/', 'workspace:', 'git+', 'git:', 'github:', 'http:', 'https:'];

export function isRegistrySpec(spec) {
  const s = String(spec).trim();
  if (s === '') return false;
  if (BAD_PREFIXES.some((p) => s.startsWith(p))) return false;
  if (s.includes('://') || s.includes('/') || s.endsWith('.tgz')) return false;
  return true;
}

const path = process.argv[2] ?? new URL('../package.json', import.meta.url);
const pkg = JSON.parse(readFileSync(path, 'utf8'));
const spec = pkg.dependencies?.monitorhq ?? '';
if (!isRegistrySpec(spec)) {
  console.error(`monitorhq-mcp depends on "${spec}", which is not a published version.`);
  console.error('Publish the monitorhq package to npm first, then run "npm run use:registry" to depend on it before publishing this one.');
  process.exit(1);
}
