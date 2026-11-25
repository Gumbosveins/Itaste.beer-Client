// Link previews (iMessage, Slack, Facebook) read the raw HTML and never run the app, so itaste.wine
// needs its own copy of index.html with wine titles, icons and share image. Caddy serves it on that host.

const WINE_HEAD: readonly (readonly [beer: string, wine: string])[] = [
  ['<meta name="theme-color" content="#ff4081" />', '<meta name="theme-color" content="#6e1f30" />'],
  [
    '<meta name="description" content="Live beer tasting with friends. Create a room, rate beers on your phone and watch the results on the big screen." />',
    '<meta name="description" content="Host a wine tasting with friends. Pick bottles from millions of wines, everyone scores on their phone and the big screen reveals the winner." />',
  ],
  ['<link rel="icon" type="image/png" href="/favicon.png" />', '<link rel="icon" type="image/svg+xml" href="/wine/favicon.svg" />'],
  ['<link rel="apple-touch-icon" href="/apple-touch-icon.png" />', '<link rel="apple-touch-icon" href="/wine/apple-touch-icon.png" />'],
  ['<meta property="og:site_name" content="iTaste.beer" />', '<meta property="og:site_name" content="iTaste.wine" />'],
  ['<meta property="og:title" content="iTaste.beer · Beer tasting, scored live" />', '<meta property="og:title" content="iTaste.wine · Wine tasting, scored live" />'],
  [
    '<meta property="og:description" content="Live beer tasting with friends. Create a room, rate beers on your phone and watch the results on the big screen." />',
    '<meta property="og:description" content="Pick the bottles from millions of wines, everyone scores on their phone and the big screen crowns the best bottle." />',
  ],
  ['<meta property="og:url" content="https://itaste.beer/" />', '<meta property="og:url" content="https://itaste.wine/" />'],
  ['<meta property="og:image" content="https://itaste.beer/og.png" />', '<meta property="og:image" content="https://itaste.wine/wine/og.png" />'],
  ['<meta property="og:image:secure_url" content="https://itaste.beer/og.png" />', '<meta property="og:image:secure_url" content="https://itaste.wine/wine/og.png" />'],
  ['<meta property="og:image:alt" content="iTaste.beer, beer tasting scored live" />', '<meta property="og:image:alt" content="iTaste.wine, wine tasting scored live" />'],
  ['<meta name="twitter:image" content="https://itaste.beer/og.png" />', '<meta name="twitter:image" content="https://itaste.wine/wine/og.png" />'],
  ['<title>iTaste.beer · Beer tasting, scored live</title>', '<title>iTaste.wine · Wine tasting, scored live</title>'],
]

/** The wine copy of index.html; throws if a tag changed so a stale beer preview never ships silently */
export function wineHtml(html: string): string {
  return WINE_HEAD.reduce((out, [beer, wine]) => {
    if (!out.includes(beer)) {
      throw new Error(`wine.html: index.html no longer contains ${beer}`)
    }
    return out.replace(beer, wine)
  }, html)
}
