// Fails when vi.json and en.json do not have exactly the same keys.
import { readFileSync } from 'node:fs';

function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keysOf(child, prefix ? `${prefix}.${key}` : key),
  );
}

function load(locale: string): Set<string> {
  const file = new URL(`../messages/${locale}.json`, import.meta.url);
  return new Set(keysOf(JSON.parse(readFileSync(file, 'utf8'))));
}

const vi = load('vi');
const en = load('en');
const missing = [
  ...[...vi].filter((key) => !en.has(key)).map((key) => `en.json is missing ${key}`),
  ...[...en].filter((key) => !vi.has(key)).map((key) => `vi.json is missing ${key}`),
];

if (missing.length > 0) {
  console.error(missing.join('\n'));
  process.exit(1);
}
console.log(`i18n: ${vi.size} keys present in vi and en`);
