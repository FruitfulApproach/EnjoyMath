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
    window.quiverdcDiagram = () => ui.quiver.export(
        "base64", ui.settings, ui.options(), ui.definitions()).data;
    // Every cell, in export order, with a key that stays with it for as long as it exists.
    const cell_keys = new WeakMap(), key_prefix = Math.random().toString(36).slice(2, 8);
    let last_key = 0;
    const key_of = (cell) => cell_keys.get(cell) ?? (cell_keys.set(cell, \`\${key_prefix}.\${++last_key}\`), cell_keys.get(cell));
    window.quiverdcCentre = () => ui.centre_view();
    window.quiverdcCells = () => ui.quiver.cells.flatMap((level) => [...level]).map((cell) => ({
        key: key_of(cell), level: cell.level, label: cell.label,
        ...(cell.is_vertex() ? { x: cell.position.x, y: cell.position.y }
            : { source: key_of(cell.source), target: key_of(cell.target), dashed: cell.options.style.body.name === "dashed" }),
    }));
    // The grid is off unless this browser's settings turn it on. Both pages share localStorage.
    window.quiverdcGrid = (on) => {
        if (ui.grid.class_list.contains("hidden") === on) ui.element.query_selector('.action[data-name="hide-grid"]').element.click();
    };
    let grid_on = false;
    try { grid_on = localStorage.getItem("quiverdc.grid") === "on"; } catch { /* off */ }
    window.quiverdcGrid(grid_on);
    // Cells are numbered as in the exported diagram: objects first, then arrows.
    window.quiverdcMark = (cells) => {
        let i = 0;
        for (const level of ui.quiver.cells) {
            for (const cell of level) cell.element.class_list.toggle("quiverdc-cycle", cells.has(i++));
        }
    };

    // For the page around: which cells are selected, and new labels {cell: label}, which can be undone in one go.
    window.quiverdcSelection = () => ui.quiver.cells.flatMap((level) => [...level]).flatMap((cell, i) => (ui.selection.has(cell) ? [i] : []));
    const cell_at = (i) => ui.quiver.cells.flatMap((level) => [...level])[i];
    window.quiverdcCell = (i) => cell_at(i)?.element.element;
    // Where a place of the grid is on the screen: (dx, dy) away from object i, or from the middle of the drawing.
    window.quiverdcPlace = (i, dx, dy) => {
        const from = cell_at(i)?.position ?? ui.position_from_offset(ui.view), scale = 2 ** ui.scale;
        const at = ui.centre_offset_from_position(new Position(from.x + dx, from.y + dy)).sub(ui.view).mul(scale);
        return [at.x + document.body.offsetWidth / 2, at.y + document.body.offsetHeight / 2];
    };
    // Is something being dragged or open, so that this is no time to change labels?
    window.quiverdcBusy = () => !ui.in_mode(UIMode.Default);
    let relabelling = false;
    window.quiverdcRelabel = (labels) => {
        const cells = ui.quiver.cells.flatMap((level) => [...level]);
        const change = Object.entries(labels).map(([i, to]) => ({ cell: cells[i], from: cells[i]?.label, to })).filter(({ cell, from, to }) => cell && from !== to);
        if (!change.length) return;
        const label = { kind: "label", labels: change }, history = ui.history;
        const last = history.present === history.actions.length ? history.actions[history.present - 1]?.actions : null;
        if (last && change.every(({ cell }) => last.some(({ kind, cells }) => kind === "create" && cells.has(cell)))) {
            // The name of something just drawn is part of drawing it, and is undone with it.
            last.push(label);
            history.effect(ui, [label], false);
        } else {
            relabelling = true;
            history.add(ui, [label], true);
            relabelling = false;
        }
        ui.panel.update(ui);
        // Someone about to type a name of their own types over this one.
        if (document.activeElement === ui.panel.label_input.element) ui.panel.focus_label_input();
    };\n`],
  ['\n    const load_quiver_from_query_string = () => {', `
    // Remove-only editing (#only=remove): everything Quiver does passes through its history, so any
    // step there that is not a deletion or a move is taken back at once. The page around it counts them.
    if (url_parameters().has("only")) {
        ui.element.class_list.add("quiverdc-remove-only");
        window.quiverdcRefused = 0;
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
                ++window.quiverdcRefused;
                ui.toolbar.update(ui);
            });
        };
        ui.switch_mode = (next) => { if (!(next instanceof UIMode.Connect)) mode(next); };

        // Things can be rearranged by dragging: an object to another place, an arrow to bend it,
        // a label along its arrow or across to the other side.
        history.add = ((guarded) => (ui, actions, ...rest) => {
            if (actions.every(({ kind }) => ["curve", "label_position", "label_alignment"].includes(kind))) add(ui, actions, ...rest);
            else guarded(ui, actions, ...rest);
        })(history.add);
        const middle = (cell) => {
            const box = (cell.is_vertex() ? cell.content_element.element : cell.arrow.label.element.element).getBoundingClientRect();
            return [box.x + box.width / 2, box.y + box.height / 2];
        };
        const clamp_to = (x, low, high) => Math.max(low, Math.min(high, x));
        let drag = null;
        document.addEventListener("pointerdown", (event) => {
            drag = null;
            if (event.button !== 0 || !ui.in_mode(UIMode.Default)) return;
            // Found by where they are, not by what is on top: the places of objects overlap the arrows.
            const cells = ui.quiver.all_cells(), x = event.clientX, y = event.clientY;
            const inside = (element) => { const r = element.element.getBoundingClientRect(); return x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3; };
            const near = (cell) => { // within a few pixels of the arrow as it runs
                if (cell.is_vertex() || cell.is_loop()) return false;
                const [ax, ay] = middle(cell.source), [bx, by] = middle(cell.target), dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy) || 1;
                const bulge = 2 * cell.options.curve * CONSTANTS.CURVE_HEIGHT * 2 ** ui.scale;
                const cx = (ax + bx) / 2 - (dy / length) * bulge, cy = (ay + by) / 2 + (dx / length) * bulge;
                for (let i = 3; i <= 17; ++i) {
                    const t = i / 20, u = 1 - t;
                    if (Math.hypot(u * u * ax + 2 * u * t * cx + t * t * bx - x, u * u * ay + 2 * u * t * cy + t * t * by - y) < 9) return true;
                }
                return false;
            };
            const vertex = cells.find((cell) => cell.is_vertex() && cell.content_element.element.contains(event.target));
            const label = !vertex && cells.find((cell) => !cell.is_vertex() && inside(cell.arrow.label.element));
            const cell = vertex || label || cells.find(near);
            if (!cell) return;
            // Quiver only hears an arrow by its own element; elsewhere the click is ours to handle.
            const taken = !vertex && !cell.element.element.contains(event.target);
            if (taken) event.stopPropagation();
            drag = { cell, taken, label: !!label, x, y, origin: ui.position_from_event(event), from: null };
        }, true);
        document.addEventListener("pointermove", (event) => {
            if (!drag) return;
            const { cell } = drag;
            if (!drag.from) {
                if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
                if (cell.is_vertex()) {
                    // Quiver's own move takes over from here, and records it.
                    const start = drag;
                    drag = null;
                    if (ui.in_mode(UIMode.Default)) {
                        const vertices = Array.from(ui.selection).filter((c) => c.is_vertex());
                        ui.switch_mode(new UIMode.PointerMove(ui, start.origin, new Set(ui.selection.has(cell) ? vertices : [cell])));
                    }
                    return;
                }
                const { curve, label_position, label_alignment } = cell.options;
                drag.from = { curve, label_position, label_alignment };
            }
            const [ax, ay] = middle(cell.source), [bx, by] = middle(cell.target);
            const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy) || 1, unit = CONSTANTS.CURVE_HEIGHT * 2 ** ui.scale;
            const px = event.clientX - ax, py = event.clientY - ay;
            const along = clamp_to((px * dx + py * dy) / length ** 2, 0, 1), right = (py * dx - px * dy) / length;
            if (drag.label) {
                const left = -(right - 4 * along * (1 - along) * cell.options.curve * unit);
                cell.options.label_position = clamp_to(Math.round(along * 20) * 5, 10, 90);
                cell.options.label_alignment = Math.abs(left) < 7 ? "centre" : left > 0 ? "left" : "right";
            } else if (!cell.is_loop()) {
                cell.options.curve = clamp_to(Math.round(right / unit), -5, 5);
            }
            for (const other of ui.quiver.transitive_dependencies([cell])) other.render(ui);
        }, true);
        const drop = () => {
            const done = drag;
            drag = null;
            if (done?.taken && !done.from) {
                // A click on an arrow that Quiver itself would not have heard.
                // After Quiver's own handlers, which would clear the selection.
                setTimeout(() => {
                    ui.deselect();
                    ui.select(done.cell);
                    ui.toolbar.update(ui);
                });
            }
            if (!done || !done.from) return;
            const edge = done.cell, to = { ...edge.options }, actions = [];
            Object.assign(edge.options, done.from);
            if (to.curve !== done.from.curve) actions.push({ kind: "curve", curves: [{ edge, from: done.from.curve, to: to.curve }] });
            if (to.label_position !== done.from.label_position) actions.push({ kind: "label_position", label_positions: [{ edge, from: done.from.label_position, to: to.label_position }] });
            if (to.label_alignment !== done.from.label_alignment) actions.push({ kind: "label_alignment", alignments: [{ edge, from: done.from.label_alignment, to: to.label_alignment }] });
            if (actions.length) history.add(ui, actions, true);
            else for (const other of ui.quiver.transitive_dependencies([edge])) other.render(ui);
        };
        document.addEventListener("pointerup", drop, true);
        document.addEventListener("pointercancel", drop, true);
    }

    const load_quiver_from_query_string = () => {`],
]);
// Quiver's dark canvas in the dark blue.
edit('quiver/main.css', [
  ['--ui-canvas: hsl(250 20% 10%);', '--ui-canvas: #13253B;'],
  ['--ui-grid: hsl(250 20% 25%);', '--ui-grid: #294563;'],
  ['--cell-colour: hsl(250 20% 95%);', '--cell-colour: #F1F7FD;'],
  ["/* The welcome / keyboard shortcuts / about panes */\n", `/* QuiverDB: the toolbar is in the bar of the page around (assets/js/db/toolbar.js), which presses the buttons here. */\n.ui .toolbar {\n    display: none;\n}\n\n.ui .pane {\n    top: 16px;\n    max-height: calc(100% - (16px + 16pt + 4px * 2 + 16px + 8px));\n}\n\n.ui > .tooltip {\n    top: 16px;\n}\n\n/* The welcome / keyboard shortcuts / about panes */\n`],
  ['/* Arrows */\n', `/* QuiverDC: remove-only editing hides what adds or changes things. */
.quiverdc-remove-only .side.panel, .quiverdc-remove-only .focus-point, .quiverdc-remove-only .label-input-container, .quiverdc-remove-only .action:is([data-name="save"], [data-name="transform"], [data-name="export"], [data-name="Save"], [data-name="Transform"]), .quiverdc-remove-only .global.panel, .quiverdc-remove-only .port {
    display: none !important;
}

/* Arrows */\n`],
  ['/* Arrows */\n', '/* Arrows */\n\n/* QuiverDC: cycles in a diagram marked as commuting. */\n.quiverdc-cycle, .quiverdc-cycle > svg, .quiverdc-cycle .label {\n    color: hsl(10 70% 43%) !important;\n    fill: hsl(10 70% 43%);\n}\n'],
]);
// The logo says Quiver DB. The letters are drawn, since a picture cannot use the page's fonts; in the dark theme
// the picture is inverted, and turning the hue back keeps their colour.
const DB = (colour) => `<path fill="none" stroke="${colour}" stroke-width="12" stroke-linejoin="round" d="M246 112v40h14a20 20 0 0 0 0-40zM304 112v40h18a10.5 10.5 0 0 0 0-21h-18 16a9.5 9.5 0 0 0 0-19z"/></svg>`;
edit('quiver/quiver.svg', [['</svg>', DB('#0b7fe8')]]);
edit('quiver/quiver-blue.svg', [['</svg>', DB('#c2ec40')]]);
edit('quiver/main.css', [['.dark-theme a > .logo {\n    filter: invert(1);', '.dark-theme a > .logo {\n    filter: invert(1) hue-rotate(180deg);']]);
let html = readFileSync('quiver/index.html', 'utf8');
html = html.replace(/ *<!-- Web app manifest -->[\s\S]*?<\/script>\n(?=<\/head>)/, '');
writeFileSync('quiver/index.html', html);
