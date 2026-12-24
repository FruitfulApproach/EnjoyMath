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
    };

    // For the page around: which cells are selected, and new labels {cell: label}, which can be undone in one go.
    window.enjoymathSelection = () => ui.quiver.cells.flatMap((level) => [...level]).flatMap((cell, i) => (ui.selection.has(cell) ? [i] : []));
    const cell_at = (i) => ui.quiver.cells.flatMap((level) => [...level])[i];
    window.enjoymathCell = (i) => cell_at(i)?.element.element;
    // Where a place of the grid is on the screen: (dx, dy) away from object i, or from the middle of the drawing.
    window.enjoymathPlace = (i, dx, dy) => {
        const from = cell_at(i)?.position ?? ui.position_from_offset(ui.view), scale = 2 ** ui.scale;
        const at = ui.centre_offset_from_position(new Position(from.x + dx, from.y + dy)).sub(ui.view).mul(scale);
        return [at.x + document.body.offsetWidth / 2, at.y + document.body.offsetHeight / 2];
    };
    let relabelling = false;
    window.enjoymathRelabel = (labels) => {
        const cells = ui.quiver.cells.flatMap((level) => [...level]);
        const change = Object.entries(labels).map(([i, to]) => ({ cell: cells[i], from: cells[i]?.label, to })).filter(({ cell, from, to }) => cell && from !== to);
        if (!change.length) return;
        relabelling = true;
        ui.history.add(ui, [{ kind: "label", labels: change }], true);
        relabelling = false;
        ui.panel.update(ui);
    };\n`],
  ['\n    const load_quiver_from_query_string = () => {', `
    // Remove-only editing (#only=remove): everything Quiver does passes through its history, so any
    // step there that is not a deletion or a move is taken back at once. The page around it counts them.
    if (url_parameters().has("only")) {
        ui.element.class_list.add("em-remove-only");
        window.enjoymathRefused = 0;
        const history = ui.history, add = history.add.bind(history), mode = ui.switch_mode.bind(ui);
        let back_to = null;
        history.add = (ui, actions, ...rest) => {
            const before = history.present;
            add(ui, actions, ...rest);
            if (relabelling || back_to !== null || actions.every(({ kind }) => ["delete", "move"].includes(kind))) return;
            back_to = before;
            // Quiver finishes what it was doing first.
            setTimeout(() => {
                while (history.present > back_to) history.undo(ui);
                ui.quiver.flush(history.present);
                history.actions.splice(history.present);
                history.states.splice(history.present + 1);
                history.permanentise();
                back_to = null;
                ++window.enjoymathRefused;
                ui.toolbar.update(ui);
            });
        };
        ui.switch_mode = (next) => { if (!(next instanceof UIMode.Connect)) mode(next); };
    }

    const load_quiver_from_query_string = () => {`],
]);
// Quiver's dark canvas in the dark blue.
edit('quiver/main.css', [
  ['--ui-canvas: hsl(250 20% 10%);', '--ui-canvas: #13253B;'],
  ['--ui-grid: hsl(250 20% 25%);', '--ui-grid: #294563;'],
  ['--cell-colour: hsl(250 20% 95%);', '--cell-colour: #F1F7FD;'],
  ['/* Arrows */\n', `/* EnjoyMath: remove-only editing hides what adds or changes things. */
.em-remove-only .side.panel, .em-remove-only .focus-point, .em-remove-only .label-input-container, .em-remove-only .action:is([data-name="save"], [data-name="transform"], [data-name="export"], [data-name="Save"], [data-name="Transform"]), .em-remove-only .global.panel, .em-remove-only .port {
    display: none !important;
}

/* Arrows */\n`],
  ['/* Arrows */\n', '/* Arrows */\n\n/* EnjoyMath: cycles in a diagram marked as commuting. */\n.em-cycle, .em-cycle > svg, .em-cycle .label {\n    color: hsl(10 70% 43%) !important;\n    fill: hsl(10 70% 43%);\n}\n'],
]);
let html = readFileSync('quiver/index.html', 'utf8');
html = html.replace(/ *<!-- Web app manifest -->[\s\S]*?<\/script>\n(?=<\/head>)/, '');
writeFileSync('quiver/index.html', html);
