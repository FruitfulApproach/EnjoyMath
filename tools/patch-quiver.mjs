// Turns a checkout of github.com/varkor/quiver/src into the copy in quiver/.
// Usage: node tools/patch-quiver.mjs   (after copying quiver/src over quiver/)
// Changes: KaTeX from the CDN, no service worker, the site's dark colours, and one function that lets the
// surrounding page read the diagram. (A page cannot read inside q.uiver.app itself,
// because browsers block that between two different sites.)
import { readFileSync, writeFileSync } from 'node:fs';
const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.19.1/dist';
const edit = (file, swaps) => {
  let s = readFileSync(file, 'utf8');
  for (const [from, to] of swaps) {
    if (s.includes(to)) continue;
    if (!s.includes(from)) throw new Error(`${file}: Quiver changed, cannot find: ${from}`);
    s = s.replace(from, () => to);
  }
  writeFileSync(file, s);
};
edit('quiver/ui.mjs', [
  ['import("/KaTeX/katex.mjs")', `import("${KATEX}/katex.mjs")`],
  ['href: "KaTeX/katex.css"', `href: "${KATEX}/katex.min.css"`],
  ['    ui.initialise();\n', `    ui.initialise();
    window.enjoymathDiagram = () => ui.quiver.export(
        "base64", ui.settings, ui.options(), ui.definitions()).data;
    // The grid is off unless this browser's settings turn it on. Both pages share localStorage.
    window.enjoymathGrid = (on) => {
        if (ui.grid.class_list.contains("hidden") === on) ui.element.query_selector('.action[data-name="hide-grid"]').element.click();
    };
    let grid_on = false;
    try { grid_on = localStorage.getItem("enjoymath.grid") === "on"; } catch { /* off */ }
    window.enjoymathGrid(grid_on);
    // Cells are numbered as in the exported diagram: objects first, then arrows.
    window.enjoymathMark = (cells) => {
        let i = 0;
        for (const level of ui.quiver.cells) {
            for (const cell of level) cell.element.class_list.toggle("em-cycle", cells.has(i++));
        }
    };\n`],
]);
// Quiver's dark canvas in the site's off-black.
edit('quiver/main.css', [
  ['--ui-canvas: hsl(250 20% 10%);', '--ui-canvas: #111411;'],
  ['--ui-grid: hsl(250 20% 25%);', '--ui-grid: #353D35;'],
  ['--cell-colour: hsl(250 20% 95%);', '--cell-colour: #F1F4F1;'],
  ['/* Arrows */\n', '/* Arrows */\n\n/* EnjoyMath: cycles in a diagram marked as commuting. */\n.em-cycle, .em-cycle > svg, .em-cycle .label {\n    color: hsl(0 85% 50%) !important;\n    fill: hsl(0 85% 50%);\n}\n'],
]);
let html = readFileSync('quiver/index.html', 'utf8');
html = html.replace(/ *<!-- Web app manifest -->[\s\S]*?<\/script>\n(?=<\/head>)/, '');
writeFileSync('quiver/index.html', html);
