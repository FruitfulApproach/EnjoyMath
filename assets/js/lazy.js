// Long lists draw their diagrams only when they come near the screen.
const seen = 'IntersectionObserver' in window ? new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) { seen.unobserve(e.target); e.target.fill?.(); } }, { rootMargin: '900px' }) : null;
export function lazy(el, fill) { el.fill = () => { el.fill = null; el.replaceChildren(...fill()); el.classList.remove('is-waiting'); }; el.classList.add('is-waiting'); if (seen) seen.observe(el); else el.fill(); return el; }
