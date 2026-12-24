// Site settings. On <you>.github.io the owner and repository are read from the
// address, so owner only needs filling in for a custom domain or local preview.
export default {
  owner: '',
  repo: 'HomeyMath',
  // From Google Search Console, “HTML tag”: only the code inside content="…".
  googleVerification: '',
  // From Bing Webmaster Tools, “HTML Meta Tag”.
  bingVerification: '',
  // KaTeX macros available on every page.
  macros: {
    '\\N': '\\mathbb{N}', '\\Z': '\\mathbb{Z}', '\\Q': '\\mathbb{Q}', '\\R': '\\mathbb{R}', '\\C': '\\mathbb{C}',
    '\\id': '\\mathrm{id}', '\\Hom': '\\operatorname{Hom}', '\\coker': '\\operatorname{coker}', '\\im': '\\operatorname{im}',
  },
};
