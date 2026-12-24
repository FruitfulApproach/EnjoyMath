// Site settings. On <you>.github.io the owner and repository are read from the
// address, so owner only needs filling in for a custom domain or local preview.
export default {
  owner: '',
  repo: 'HomeyMath',
  // Lets readers sign in once, so their changes are sent without leaving the site. README.md says how to fill these in.
  github: {
    clientId: '', // of the GitHub App
    exchange: '', // the address of the worker, https://….workers.dev
  },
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
