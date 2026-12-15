// Builds one web page showing every diagram in docs/diagrams: the Mermaid text is drawn in the page,
// and each diagram also links to its draw.io file in the viewer (no download or import).
// Usage: node scripts/diagrams-page.mjs <output.html>
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

const root = new URL('../docs/diagrams/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');

/** The diagram travels after the #, which browsers do not send to the server. */
const viewerLink = (xml) =>
  `https://viewer.diagrams.net/?lightbox=1&nav=1#R${encodeURIComponent(
    deflateRawSync(Buffer.from(encodeURIComponent(xml))).toString('base64'),
  )}`;

const diagrams = readdirSync(root)
  .filter((name) => /^\d\d-.+\.md$/.test(name))
  .sort()
  .map((name) => {
    const text = read(name);
    const pages = [...text.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((found) => ({
      title: [...text.slice(0, found.index).matchAll(/^##+ (.+)$/gm)].at(-1)?.[1] ?? '',
      code: found[1],
    }));
    const drawio = `drawio/${name.replace(/\.md$/, '.drawio')}`;
    return {
      id: `d${name.slice(0, 2)}`,
      title: (text.match(/^# (.+)$/m)?.[1] ?? name).replace(/`/g, ''),
      pages,
      drawio: existsSync(new URL(drawio, root)) ? viewerLink(read(drawio)) : null,
    };
  });

// "<" is escaped so that no diagram text can close the script element.
const data = JSON.stringify(diagrams).replace(/</g, '\\u003c');

const page = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sơ đồ Scorns</title>
<meta name="claude:search" content="All diagrams of the Scorns bakery project on one page: use cases, ERD, sequence, state and activity diagrams. Pick one in the list to draw it, zoom, or open its draw.io version in the diagrams.net viewer.">
<style>
:root{--bg:#F6EEDC;--card:#FBF7EE;--ink:#3B2A1E;--soft:#5A4636;--line:#D9C6A5;--accent:#6B4226;--on:#F6EEDC}
@media (prefers-color-scheme:dark){:root{--bg:#211812;--card:#32261C;--ink:#F6EEDC;--soft:#D9C6A5;--line:#5A4636;--accent:#D4A24C;--on:#3B2A1E}}
:root[data-theme=light]{--bg:#F6EEDC;--card:#FBF7EE;--ink:#3B2A1E;--soft:#5A4636;--line:#D9C6A5;--accent:#6B4226;--on:#F6EEDC}
:root[data-theme=dark]{--bg:#211812;--card:#32261C;--ink:#F6EEDC;--soft:#D9C6A5;--line:#5A4636;--accent:#D4A24C;--on:#3B2A1E}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif;display:grid;grid-template-columns:300px minmax(0,1fr);min-height:100vh}
nav{border-right:1px solid var(--line);padding:12px;max-height:100vh;overflow:auto;position:sticky;top:0}
nav h1{font-size:18px;margin:4px 8px 10px}
nav a{display:block;color:var(--ink);text-decoration:none;padding:7px 8px;border-radius:6px}
nav a[aria-current]{background:var(--accent);color:var(--on)}
main{padding:16px;min-width:0}
h2{font-size:21px;margin:0 0 10px}
h3{font-size:15px;color:var(--soft);margin:22px 0 8px}
.bar{display:flex;flex-wrap:wrap;gap:8px}
.btn{font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:6px;padding:8px 14px;cursor:pointer;text-decoration:none}
.btn.main{background:var(--accent);color:var(--on);border-color:var(--accent)}
.box{overflow:auto;background:#FBF7EE;color:#3B2A1E;border:1px solid var(--line);border-radius:8px;padding:12px;max-height:80vh}
.box svg{display:block;margin:0 auto;height:auto}
@media (max-width:760px){body{display:block}nav{position:static;max-height:40vh;border-right:0;border-bottom:1px solid var(--line)}}
</style>
</head>
<body>
<nav aria-label="Danh sách sơ đồ"><h1>Sơ đồ Scorns</h1><div id="list"></div></nav>
<main>
<h2 id="title"></h2>
<div class="bar">
<a id="drawio" class="btn main" target="_blank" rel="noopener">Mở bản draw.io</a>
<button class="btn" type="button" id="out">Thu nhỏ</button>
<button class="btn" type="button" id="in">Phóng to</button>
</div>
<div id="pages"></div>
</main>
<script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
<script>
const diagrams = ${data};
const byId = (id) => document.getElementById(id);
let zoom = 1;
let drawn = 0;
mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' });

for (const diagram of diagrams) {
  const link = document.createElement('a');
  link.href = '#' + diagram.id;
  link.textContent = diagram.title;
  byId('list').append(link);
}

function resize() {
  for (const svg of document.querySelectorAll('.box svg')) {
    const width = Number(svg.getAttribute('viewBox').split(' ')[2]);
    svg.style.maxWidth = 'none';
    svg.style.width = Math.round(width * zoom) + 'px';
  }
}

async function show() {
  const diagram = diagrams.find((d) => '#' + d.id === location.hash) ?? diagrams[0];
  const mine = ++drawn;
  zoom = 1;
  for (const link of byId('list').children) {
    if (link.getAttribute('href') === '#' + diagram.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  byId('title').textContent = diagram.title;
  byId('drawio').hidden = !diagram.drawio;
  if (diagram.drawio) byId('drawio').href = diagram.drawio;
  byId('pages').replaceChildren();
  for (const [index, part] of diagram.pages.entries()) {
    const heading = document.createElement('h3');
    heading.textContent = part.title;
    const box = document.createElement('div');
    box.className = 'box';
    box.textContent = 'Đang vẽ…';
    byId('pages').append(heading, box);
    try {
      const { svg } = await mermaid.render('svg-' + mine + '-' + index, part.code);
      if (mine !== drawn) return;
      box.innerHTML = svg;
    } catch {
      box.textContent = 'Không vẽ được ở đây. Hãy dùng nút "Mở bản draw.io".';
    }
  }
}

byId('in').addEventListener('click', () => { zoom *= 1.25; resize(); });
byId('out').addEventListener('click', () => { zoom /= 1.25; resize(); });
addEventListener('hashchange', show);
show();
</script>
</body>
</html>
`;

const output = process.argv[2];
if (!output) throw new Error('give the output file');
writeFileSync(output, page);
console.log(`${diagrams.length} diagrams, ${Math.round(page.length / 1024)} KB -> ${output}`);
