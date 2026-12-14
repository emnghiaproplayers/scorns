// Quick check of a deployed environment: does the new version answer the way it should?
// Usage: pnpm smoke [--version <git sha>] [--wait <seconds>] [--api <url>] [--web <url>]
// Defaults to production. --wait keeps polling until the API runs that version.

const option = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return (at > 0 && process.argv[at + 1]) || fallback;
};
const api = option('api', 'https://scorns-api-zqc3.onrender.com').replace(/\/$/, '');
const web = option('web', 'https://scorns.vercel.app').replace(/\/$/, '');
const version = option('version', '').slice(0, 7);
const waitSeconds = Number(option('wait', '0'));

/** A free Render service sleeps; the first request may need about a minute. */
const get = (url) => fetch(url, { signal: AbortSignal.timeout(90_000) });

const json = async (url) => {
  const response = await get(url);
  if (!response.ok) throw new Error(`status ${response.status}`);
  return response.json();
};

const expectStatus = async (url, status) => {
  const response = await get(url);
  if (response.status !== status) throw new Error(`status ${response.status}, wanted ${status}`);
};

const checks = [
  [
    'API is healthy and reaches the database',
    async () => {
      const health = await json(`${api}/health`);
      if (health.database !== 'up') throw new Error(`database ${health.database}`);
      if (version && health.version !== version) {
        throw new Error(`version ${health.version}, wanted ${version}`);
      }
    },
  ],
  [
    'categories are listed',
    async () => {
      const { items } = await json(`${api}/categories`);
      if (!items?.length) throw new Error('no categories');
    },
  ],
  [
    'a product can be opened',
    async () => {
      const { items } = await json(`${api}/products?limit=1`);
      if (!items?.length) throw new Error('no products');
      await json(`${api}/products/${items[0].slug}`);
    },
  ],
  ['invalid input is refused', () => expectStatus(`${api}/products?limit=999`, 400)],
  ['API docs open', () => expectStatus(`${api}/docs`, 200)],
  ['website opens', () => expectStatus(web, 200)],
  [
    'website reaches the API through its proxy',
    async () => {
      const health = await json(`${web}/api/health`);
      if (health.status !== 'ok') throw new Error('unexpected answer');
    },
  ],
];

/** A deploy takes a few minutes; the old version keeps answering until the new one is ready. */
const waitForVersion = async () => {
  const deadline = Date.now() + waitSeconds * 1000;
  while (Date.now() < deadline) {
    const live = await json(`${api}/health`).then(
      (health) => health.version,
      () => undefined,
    );
    if (live === version) return;
    console.log(`waiting for ${version}, live is ${live ?? 'not answering'}`);
    await new Promise((resolve) => setTimeout(resolve, 20_000));
  }
};

if (version && waitSeconds > 0) await waitForVersion();

let failed = 0;
for (const [name, check] of checks) {
  try {
    await check();
    console.log(`ok    ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${name}: ${error.message}`);
  }
}
console.log(
  failed ? `${failed} of ${checks.length} checks failed` : `all ${checks.length} checks passed`,
);
process.exitCode = failed ? 1 : 0;
