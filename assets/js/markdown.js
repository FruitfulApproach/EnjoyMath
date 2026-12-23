// Markdown with $…$, $$…$$ and ::: blocks, and the house rule: a statement is followed by an exercise, never a proof.
// Works in the browser and in Node, so the pages search engines read say the same as the app.
import { STATEMENTS } from './format.js';
import { TAGGABLE, splitLabel, statementKey } from './tags.js';

const KINDS = [...STATEMENTS, 'definition', 'example', 'remark', 'exercise', 'proof', 'hint'];
export const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** math(tex, display) returns HTML. renderer overrides marked's own. */
export function markdown(Marked, math, renderer = {}) {
  const md = new Marked({
    gfm: true, renderer,
    extensions: [
      {
        name: 'mathBlock', level: 'block',
        start: (s) => s.match(/^ {0,3}\$\$/m)?.index,
        tokenizer(s) {
          const m = s.match(/^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/);
          return m && { type: 'mathBlock', raw: m[0], tex: m[1].trim() };
        },
        renderer: (t) => `<p>${math(t.tex, true)}</p>`,
      },
      {
        name: 'mathInline', level: 'inline',
        start: (s) => s.indexOf('$') < 0 ? undefined : s.indexOf('$'),
        tokenizer(s) {
          let m = s.match(/^\$\$((?:\\[\s\S]|[^\\$])+?)\$\$/);
          if (m) return { type: 'mathInline', raw: m[0], tex: m[1].trim(), display: true };
          m = s.match(/^\$(?!\s)((?:\\[\s\S]|[^\\$])*?(?:\\[\s\S]|[^\\$\s]))\$(?!\d)/);
          return m && { type: 'mathInline', raw: m[0], tex: m[1] };
        },
        renderer: (t) => math(t.tex, t.display),
      },
      {
        name: 'directive', level: 'block',
        start: (s) => s.match(/^:::/m)?.index,
        tokenizer(s) {
          const m = s.match(/^(:{3,}) *(\w+) *(.*)\n([\s\S]*?)\n\1 *(?:\n|$)/);
          if (!m || !KINDS.includes(m[2])) return;
          const { name, tags } = splitLabel(m[3]);
          return { type: 'directive', raw: m[0], kind: m[2], label: name, tags, body: m[4], tokens: this.lexer.blockTokens(m[4], []), labelTokens: this.lexer.inlineTokens(name) };
        },
        renderer(t) {
          const inner = this.parser.parse(t.tokens), name = this.parser.parseInline(t.labelTokens);
          if (t.kind === 'hint') return `<details class="hint"><summary>${name || 'Hint'}</summary>${inner}</details>`;
          return statement(t.kind, name, inner, t.number);
        },
      },
    ],
  });
  function statement(kind, name, inner, number) {
    const isEx = kind === 'exercise' || kind === 'proof';
    const label = kind === 'proof' ? 'Proof, as an exercise' : `${cap(kind)}${number ? ` ${number}` : ''}`;
    return `<section class="stmt stmt-${isEx ? 'exercise' : kind}"><h3 class="stmt-label"><span class="stmt-tag">${label}</span>${name ? `<span class="stmt-name">${name}</span>` : ''}</h3><div class="stmt-body">${inner}${isEx ? '<span class="working-slot"></span>' : ''}</div></section>`;
  }
  /** Returns [{html, raw}] for each top-level block; raw is the exact source. */
  function blocks(src) {
    const tokens = md.lexer(src);
    const counts = {};
    const out = [];
    const real = tokens.filter((t) => t.type !== 'space');
    real.forEach((t, i) => {
      if (t.type === 'directive' && !['remark', 'proof', 'hint'].includes(t.kind)) {
        const series = t.kind === 'exercise' ? 'exercise' : 'statement';
        t.number = counts[series] = (counts[series] ?? 0) + 1;
      }
      out.push({ html: md.parser([t]), raw: t.raw.replace(/\n+$/, ''), ...(t.type === 'directive' && TAGGABLE.includes(t.kind) && { tags: t.tags, key: statementKey(t.kind, t.label, t.body), kind: t.kind, name: t.label, number: t.number }) });
      const next = real[i + 1];
      if (t.type === 'directive' && STATEMENTS.includes(t.kind) && !(next?.type === 'directive' && ['exercise', 'proof'].includes(next.kind))) {
        out.push({ html: statement('proof', '', `<p>Prove ${cap(t.kind)} ${t.number}.</p>`), raw: null });
      }
    });
    return out;
  }
  return { md, blocks };
}
