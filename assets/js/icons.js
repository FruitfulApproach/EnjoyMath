const P = {
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  paste: '<path d="M9 5H6.5A1.5 1.5 0 0 0 5 6.5v12A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17.5 5H15"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5"/>',
  edit: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z M14 6.5L17.5 10"/>',
  grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g>', close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 13l4.5 4.5L19 7"/>',
  exact: '<circle cx="12" cy="12" r="3.2"/><path d="M2 12h6.5M15.5 12H22M19 9l3 3-3 3"/>',
  swap: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', swapv: '<path d="M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4"/>', glue: '<path d="M12 3v18M3 7h5v10H3M21 7h-5v10h5"/>',
  before: '<path d="M19 12H5M11 6l-6 6 6 6"/>', after: '<path d="M5 12h14M13 6l6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
};
export const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
