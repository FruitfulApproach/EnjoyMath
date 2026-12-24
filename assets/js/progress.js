// What has been written and finished in a list of exercises. Kept in the browser.
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch { return false; } };

/** keys: where each answer is kept. An exercise counts as finished once it has an answer and has been marked so. */
export const progress = (keys, get = read, set = write) => {
  const text = (i) => get(keys[i]) ?? '', done = (i) => text(i).trim() !== '' && get(`${keys[i]}:done`) === '1';
  return {
    text, done,
    write(i, value) { const ok = set(keys[i], value); if (!value.trim()) set(`${keys[i]}:done`, null); return ok; },
    finish(i, on) { set(`${keys[i]}:done`, on && text(i).trim() ? '1' : null); },
    /** The first of these still to do, or the first one if all are done. */
    next: (from, to) => { for (let i = from; i < to; i++) if (!done(i)) return i; return from; },
    count: (from, to) => { let n = 0; for (let i = from; i < to; i++) n += done(i); return n; },
  };
};
