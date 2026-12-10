// Fails early with an actionable message when a connection string is malformed.
// Never prints the value: only the variable name and what is wrong with it.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

function problemWith(value: string): string | null {
  if (/^["']/.test(value)) return 'starts with a quote character; remove the quotes';
  if (/^\s|\s$/.test(value)) return 'has leading or trailing whitespace or a line break';
  if (/^[A-Z_]+=/.test(value)) return 'starts with "NAME="; paste only the part after "="';
  if (/^\*+|^•+/.test(value)) return 'is a masked placeholder, not the real value';
  if (!/^postgres(ql)?:\/\//.test(value)) return 'does not start with postgresql://';
  return null;
}

const failures = ['DATABASE_URL', 'DIRECT_URL'].flatMap((name) => {
  const value = process.env[name];
  if (!value) return name === 'DATABASE_URL' ? [`${name} is empty`] : [];
  const problem = problemWith(value);
  return problem ? [`${name} ${problem} (length ${value.length})`] : [];
});

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
