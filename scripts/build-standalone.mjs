import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

let html = read('index.html');
const css = read('styles.css');
const sqlAsm = read('vendor/sql-asm.js');

// Replace stylesheet link with inline style
html = html.replace(
  '<link rel="stylesheet" href="styles.css" />',
  `<style>\n${css}\n</style>`
);

// Replace vendor sql-asm.js script with inline pure-JS sql-asm.js so it works offline via file://
html = html.replace(
  '<script src="vendor/sql-asm.js"></script>',
  `<script>\n${sqlAsm}\n</script>`
);

// Inline app data & JS modules
const scripts = [
  'data/curriculum.js',
  'data/cases-basic.js',
  'data/cases-medium.js',
  'data/cases-advanced.js',
  'data/basic-mcqs.js',
  'data/more-mcqs.js',
  'data/playground.js',
  'data/journal.js',
  'js/haystack.js',
  'js/i18n.js',
  'js/engine.js',
  'js/erd.js',
  'js/visualizer.js',
  'js/app.js',
];

for (const s of scripts) {
  const code = read(s).replace(/<\/script/gi, '<\\/script');
  html = html.replace(`<script src="${s}"></script>`, `<script>\n${code}\n</script>`);
}

// Inline generated noir JPG illustrations as base64 data URIs so offline standalone keeps 100% of artwork
const assetsDir = path.join(root, 'assets');
if (fs.existsSync(assetsDir)) {
  for (const fname of fs.readdirSync(assetsDir)) {
    if (!/\.(jpg|jpeg|png)$/i.test(fname)) continue;
    const mime = fname.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    const b64 = fs.readFileSync(path.join(assetsDir, fname)).toString('base64');
    html = html.split(`assets/${fname}`).join(`data:${mime};base64,${b64}`);
  }
}

const outPath = path.join(root, 'dist', 'casefile-sql-standalone.html');
fs.writeFileSync(outPath, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built standalone offline app: ${outPath} (${kb} KB)`);
