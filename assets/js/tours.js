// The tutorials. See tour.js for what a step can say. Selectors here follow the pages they point at,
// so when a page changes, tests/tours.test.mjs and a run through the tutorial show what moved.
import { openQuiver } from './quiver.js';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
const shown = (e) => !!e && e.getClientRects().length > 0;
const button = (scope, text) => () => all(`${scope} button, ${scope} a`).find((b) => b.textContent.trim().startsWith(text) && shown(b));
const press = (find) => () => (typeof find === 'function' ? find() : $(find))?.click();
/** On a phone the menu is folded away. */
const menu = () => { const t = $('.navbar-toggler'); if (shown(t) && !$('#nav').classList.contains('show')) t.click(); };
const quiver = () => { if (!$('#quiver-modal').classList.contains('show')) $('.site-bar [data-act="search"]').click(); };
const drawing = () => { try { return $('#quiver-frame').contentWindow.quiverdcDiagram().match(/q=([^&]+)/)?.[1] ?? ''; } catch { return ''; } };
const cells = () => { try { return JSON.parse(atob(decodeURIComponent(drawing()))); } catch { return [0, 0]; } };
const SQUARE = [0, 4, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'C'], [1, 1, 'D'], [0, 1, 'f'], [0, 2, 'g', 2], [1, 3, 'h'], [2, 3, 'k', 2]];
const dialog = (id, opener) => () => { if (!$(id).classList.contains('show')) (typeof opener === 'function' ? opener() : $(opener))?.click(); };

const BOARD = '#/prove/kernel-row-of-a-rectangle', cards = () => all('.sequence .step');
const rulesFor = (i) => () => cards()[i]?.querySelector('.is-rules')?.click();
/** The search result that applies a rule in one particular way. */
const result = (rule, want) => () => all('#rules-panel .result').find((r) => r.dataset.rule === rule && Object.entries(want).every(([k, v]) => JSON.parse(r.dataset.sub)[k] === v));
const inResult = (rule, want, sel) => () => result(rule, want)()?.querySelector(sel);
const LEFT = { f: 'f', a: 'a', b: 'b' }, RIGHT = { f: 'g', a: 'b', b: 'c' };
const type = (find, text) => () => { const i = typeof find === 'function' ? find() : $(find); i.value = text; i.dispatchEvent(new Event('input', { bubbles: true })); };

export const TOURS = [
  { id: 'around', title: 'Find your way around', about: 'What is on the site and where to find it.', page: /^#\/$/, steps: [
    { go: '#/', at: '.hero h1', title: 'Welcome to QuiverDC', text: 'This is a mathematics reference in which every proof is left to you. Definitions and theorems are stated in full. Where a proof would go, there is an exercise.' },
    { go: '#/', at: '.tile', title: 'The reference', text: 'Each cover is a page. Its picture is the first diagram on it.' },
    { open: menu, at: '[data-nav="rules"]', title: 'Rules and chases', text: 'Rules are theorems written in diagrams: this diagram implies that one. Chases are their proofs, one diagram at a time.' },
    { open: menu, at: '[data-nav="categories"]', title: 'Categories', text: 'Where diagrams live, and the functors between them.' },
    { at: '.site-bar [data-act="search"]', title: 'Search by diagram', text: 'Draw a shape and find every diagram that has it. This works from any page.' },
    { at: '.settings-button', title: 'Settings', text: 'Turn tutorial mode on or off here, choose how many proof steps to see at once, and switch the grid in the diagram editor. Next to it is the switch between the light and dark theme.' },
  ] },
  { id: 'read', title: 'Read a page and do an exercise', about: 'Statements, working space and comments.', page: /^#\/read\//, steps: [
    { go: '#/read/reference/pullbacks', at: '.stmt-definition', title: 'A definition', text: 'The bar on the left tells you what you are looking at: yellow for a definition, blue for a theorem, orange for something you do.' },
    { go: '#/read/reference/pullbacks', at: '.cd-box .cd-actions', title: 'Every diagram is live', text: 'Open this menu to list its equal paths and light them up, copy the diagram, change it in the editor, or take its image under a functor.' },
    { go: '#/read/reference/pullbacks', at: '.ex-panel', open: () => $('.ex-line .btn')?.click(), title: 'Do an exercise', text: 'Exercises open down here, so the diagrams above stay in view. Write your answer on the left and see it set on the right, with mathematics between dollar signs. Tick the box when you have finished, and Forward takes you to the next one.\n\nIt is saved in this browser only. Nobody else sees it.' },
    { go: '#/read/reference/pullbacks', at: button('.page-acts', 'Comment'), title: 'Suggest an improvement', text: 'Press Comment, then pick a passage. You can leave a remark or offer new wording.' },
    { go: '#/read/reference/pullbacks', at: button('.page-acts', 'Edit'), title: 'Or edit the whole page', text: 'Edit opens the page’s source. Your version goes to the owner as a proposal.' },
  ] },
  { id: 'search', title: 'Search by diagram', about: 'Draw a shape, find it in the database, add a new one.', page: /^#\/diagrams/, steps: [
    { at: '.site-bar [data-act="search"]', title: 'Open the diagram editor', text: 'Press Search by diagram.', need: () => $('#quiver-modal').classList.contains('show'), act: quiver },
    { open: quiver, at: '#quiver-frame', title: 'Draw a square', text: 'Double-click for an object. Drag from one object to another for an arrow, and type to label it.\n\nDraw four objects and four arrows round a square, or press Show me.', need: () => { const q = cells(); return q[1] >= 2 && q.length - 2 - q[1] >= 4; }, act: () => openQuiver({ diagram: SQUARE, meta: { commutes: true, category: 'any' } }) },
    { open: quiver, at: '.quiver-meta', title: 'What the diagram claims', text: 'Say whether it commutes, and in which category. A commuting diagram has no cycles. If you draw one, it turns red.' },
    { open: quiver, at: '[data-act="run-search"]', title: 'Search', text: 'Press Search this shape. Names, arrow styles and layout don’t matter, only which arrows go where.', need: () => !!$('#results .match') || /No diagram of this shape/.test($('#results').textContent), act: press('[data-act="run-search"]') },
    { open: quiver, at: '#results', title: 'Matches', text: 'Every diagram with this shape. Double-click one to open it. References, below the drawing, lists the rules and proofs it appears in.' },
    { open: quiver, at: '[data-act="add-diagram"]', title: 'Add yours', text: 'Is it missing? Add to database asks for a name and the categories it is valid in, and then sends it as a proposal.' },
  ] },
  { id: 'rule', title: 'Read a rule and its proof', about: 'Follow a theorem and a checked proof, diagram by diagram.', page: /^#\/(rules|chases)/, steps: [
    { go: '#/rules/taking-a-kernel-row', at: '.chain', title: 'A rule', text: 'Read the big arrow as “implies”. Whenever you have a diagram like the first, you also have the second.' },
    { go: '#/rules/taking-a-kernel-row', at: '.chain .is-category', title: 'Where it holds', text: 'This one needs an abelian category. Press a badge to read about the category.' },
    { go: '#/rules/taking-a-kernel-row', at: '.acts-more', title: 'Longer statements', text: 'With three or more diagrams, all but the last are hypotheses. In this menu, “How to read this statement” explains it. Comment, Edit and Delete are here too.' },
    { go: '#/rules/taking-a-kernel-row', at: '.chase-card', title: 'Its proofs', text: 'A rule can have many proofs. Each shows where it starts, where it ends, who wrote it, and whether every step is checked.' },
    { go: '#/chases/taking-a-kernel-row/restrict-f-to-the-kernels', at: '.stage-text', title: 'Why each step holds', text: 'Every step names its reason: a rule, two steps glued together, or an exercise for you.' },
    { go: '#/chases/taking-a-kernel-row/restrict-f-to-the-kernels', at: '[aria-label="Next step"]', title: 'Go through it', text: 'Press the arrow to move on by one step. Earlier steps stay in view, and you can choose above how many.', need: () => all('.film').findIndex((f) => f.classList.contains('is-on')) > 0 || all('[aria-label="Next step"]')[0]?.disabled, act: press('[aria-label="Next step"]') },
    { go: '#/chases/taking-a-kernel-row/restrict-f-to-the-kernels', at: '.film-strip', title: 'Jump anywhere', text: 'A green edge means the step is checked, orange means it is left to you.' },
  ] },
  { id: 'quantifiers', title: 'For every and there is', about: 'What solid and dashed arrows mean.', page: /^#\/rules\//, steps: [
    { go: '#/rules/left-identity-axiom', at: '.chain', title: 'A diagram is a sentence', text: 'Solid means “for every”. Dashed means “there is”. And whatever is drawn commutes.\n\nSo a diagram with both reads: for every choice of the solid arrows, there are dashed arrows such that everything commutes.' },
    { go: '#/rules/left-identity-axiom', at: '.chain', title: 'Solid: for every', text: 'A solid arrow f from X to Y does not name one particular arrow. It stands for every arrow from X to Y, so in words it has to be introduced by “for every f”. A letter that is never introduced like this would mean nothing.' },
    { go: '#/rules/left-identity-axiom', at: '.chain', title: 'Dashed: there is', text: 'A dashed arrow is one that the statement promises. “There is 1 from Y to Y” is drawn as a dashed arrow from Y to Y.' },
    { go: '#/rules/left-identity-axiom', at: '.chain', title: 'Both at once', text: 'Read the solid arrows first, then the dashed ones: for every solid arrow, there is a dashed arrow, such that the diagram commutes.\n\nThe order matters. “For every f there is g” lets g depend on f. “There is g for every f” asks for one g that serves them all.' },
    { go: '#/rules/left-identity-axiom', at: '.chain', title: 'Across a statement', text: 'An arrow drawn in an earlier diagram is already chosen, so it is not quantified again. Only what is new in a diagram gets “for every” or “there is”.\n\nAn arrow named after others, such as a composite or the cokernel arrow of a, is built from them. There is nothing to choose, so it reads “there is” even when drawn solid.' },
  ] },
  { id: 'prove', title: 'Prove a rule by diagram chase', about: 'Find a complete proof yourself: apply a rule twice, then glue.', page: /^#\/(prove|chases|rules)/, practice: 'quiverdc.chase:kernel-row-of-a-rectangle/new', steps: [
    { go: BOARD, at: '.goal', title: 'The goal', text: 'You have two squares side by side. Show that taking kernels gives a whole new row on top.\n\nThis is a practice proof. It is cleared away at the end, and any draft of your own comes back.' },
    { go: BOARD, at: '.sequence .step', title: 'Your proof so far', text: 'It starts with what is given. Everything you add has to follow from diagrams that are already here.' },
    { go: BOARD, at: () => cards()[0]?.querySelector('.is-rules'), title: 'Look for a rule', text: 'Press Rules on the first diagram. It lists every rule that starts from this diagram or from a part of it.', need: () => shown($('#rules-panel.show')), act: rulesFor(0) },
    { go: BOARD, open: rulesFor(0), at: '.rules-find input', title: 'Narrow it down', text: 'There are many. Type “taking a kernel”.', need: () => /kernel/.test($('.rules-find input').value) && !!result('taking-a-kernel-row', RIGHT)(), act: type('.rules-find input', 'taking a kernel') },
    { go: BOARD, open: rulesFor(0), at: inResult('taking-a-kernel-row', RIGHT, '.name-field input'), title: 'Name the new arrow', text: 'This match uses the right square, shown in green. The rule produces a new arrow. The goal calls it l, so type a lower-case L here.', need: () => inResult('taking-a-kernel-row', RIGHT, '.name-field input')()?.value.trim() === 'l', act: () => type(inResult('taking-a-kernel-row', RIGHT, '.name-field input'), 'l')() },
    { go: BOARD, at: inResult('taking-a-kernel-row', RIGHT, '.btn-success'), title: 'Apply it', text: 'Press Apply. The result joins your proof, written in your own letters.', need: () => cards().length > 1, act: () => inResult('taking-a-kernel-row', RIGHT, '.btn-success')().click() },
    { go: BOARD, at: () => cards()[0]?.querySelector('.is-rules'), title: 'Now the left square', text: 'Go back to the first diagram and press Rules again.', need: () => $('#rules-panel-title')?.textContent.endsWith('step 1') && shown($('#rules-panel.show')), act: rulesFor(0) },
    { go: BOARD, open: rulesFor(0), at: inResult('taking-a-kernel-row', LEFT, '.btn-success'), title: 'The same rule, on the left', text: 'This match uses the left square. The name k is already what the goal wants, so just press Apply.', need: () => cards().length > 2, act: () => { type('.rules-find input', 'taking a kernel')(); inResult('taking-a-kernel-row', LEFT, '.btn-success')().click(); } },
    { go: BOARD, open: () => { $('#rules-panel.show .btn-close')?.click(); if ($('.sequence.is-column')) button('.prover', 'Lay out left to right')()?.click(); }, at: () => all('.between .btn').find((b) => b.textContent.trim() === 'Glue'), title: 'Glue them', text: 'Steps 2 and 3 share a side: the column through B. When neighbours fit together like this, a Glue button appears. Point at it to see the shared path, then press it.', need: () => cards().length > 3, act: () => all('.between .btn').find((b) => b.textContent.trim() === 'Glue').click() },
    { go: BOARD, at: '.goal', title: 'Proved', text: 'That is the goal, and every step is checked. You have just proved a theorem about abelian categories.' },
    { go: BOARD, at: () => cards()[0]?.querySelector('.step-tools'), title: 'Other moves', text: 'F(·) takes the image under a functor. The plus sign lets you draw a step yourself. The pencil removes arrows from a step, or edits a hypothesis freely.' },
    { go: BOARD, at: '.sequence .between', title: 'Between two steps', text: 'Swap appears when neither step depends on the other. If a rule brings hypotheses you have not shown, buttons let you make each one a goal or an extra premise.' },
    { go: BOARD, at: '.editor-head .btn-success', title: 'Share it', text: 'With a proof of your own, press Propose. It is sent to the site’s owner, and you are credited as the author once it is accepted.' },
  ] },
  { id: 'write-rule', title: 'Write a rule', about: 'State a theorem as a chain of diagrams.', page: /^#\/(new-rule|edit-rule|rules)/, steps: [
    { go: '#/new-rule', at: '#rule-title', title: 'Name it', text: 'Give the theorem a short title.' },
    { go: '#/new-rule', at: '.step-add', title: 'Add diagrams', text: 'Draw the first diagram, then the next. The last one is the conclusion, and everything before it is a hypothesis.\n\nIf you copied a diagram elsewhere on the site, Paste puts it here.' },
    { go: '#/new-rule', at: '.doc-tabs', title: 'Words and proof', text: 'Two documents in one editor. Remark says what the rule means. Proof guides the reader with exercises. Leave it empty and the rule is marked “Proof omitted”.' },
    { go: '#/new-rule', at: '.editor-head .btn-success', title: 'Propose it', text: 'Your draft is kept in this browser until you send it.' },
  ] },
  { id: 'write', title: 'Write a page', about: 'The editor, mathematics, diagrams and sending it in.', page: /^#\/(new|edit)(\/|$)/, steps: [
    { go: '#/new', at: '#page-title', title: 'A title', text: 'This becomes the heading and the address of the page.' },
    { go: '#/new', at: '.editor', title: 'Write and see', text: 'Markdown goes on the left, the finished page appears on the right. On a phone, use the Write and Preview buttons.' },
    { go: '#/new', at: '.editor-tools', title: 'Building blocks', text: 'Insert headings, mathematics, definitions and theorems. Theorem adds an exercise along with it, because proofs here are always exercises.' },
    { go: '#/new', at: button('.editor-tools', 'Quiver diagram'), title: 'Diagrams', text: 'Draw one and insert it at the cursor. Afterwards, press its label in the text to change it.' },
    { go: '#/new', at: '.editor-head .btn-success', title: 'Propose it', text: 'You see your page on the site at once. Everyone else does when the owner agrees.' },
  ] },
  { id: 'categories', title: 'Categories and functors', about: 'Browse them, see the graph, take an image, add your own.', page: /^#\/(categories|functors|graph)/, steps: [
    { go: '#/categories', at: '.cat', title: 'A category', text: 'Each card is a category that diagrams can live in. Press its name for its functors.' },
    { go: '#/categories', at: '.nav-tabs', title: 'Three views', text: 'The categories, the functors between them, and a graph of everything at once.' },
    { go: '#/graph', at: '.graph-stage', title: 'The graph', text: 'Press a category or an arrow to see what it is. Dashed arrows are contravariant functors.' },
    { go: '#/diagrams', at: '.match .cd-actions', title: 'Move a diagram along a functor', text: 'On any diagram, open this menu and choose Take functorial image. You see the diagram and its image side by side.' },
    { go: '#/categories', at: button('.page-acts', 'Add a category'), title: 'Add a category', text: 'Press Add a category.', need: () => shown($('#cat-name')), act: () => button('.page-acts', 'Add a category')().click() },
    { go: '#/categories', open: dialog('#propose-modal', button('.page-acts', 'Add a category')), at: '#cat-name', title: 'Its name', text: 'Written in LaTeX, without dollar signs.' },
    { go: '#/categories', open: dialog('#propose-modal', button('.page-acts', 'Add a category')), at: () => $('#cat-abelian')?.parentElement, title: 'Is it abelian?', text: 'Turn this on and every rule about kernels and cokernels can be used there.' },
    { go: '#/categories', open: dialog('#propose-modal', button('.page-acts', 'Add a category')), at: '#propose-form [type="submit"]', title: 'Send it', text: 'Every proposal leaves through a button like this. It is sent to the site’s owner. We won’t press it now.' },
  ] },
];
