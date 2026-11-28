// One app, two sites: itaste.beer and itaste.wine. The domain picks the brand; ?brand=wine overrides it
// (remembered in this browser) so both can be tried on localhost and preview deploys.

export type BrandId = 'beer' | 'wine'

export interface Brand {
  id: BrandId
  site: string
  name: string
  title: string
  description: string
  themeColor: string
  item: string
  items: string
  Item: string
  Items: string
  maker: string
  Maker: string
  source: string
  detailPath: string
}

const BRANDS: Record<BrandId, Brand> = {
  beer: {
    id: 'beer',
    site: 'itaste.beer',
    name: 'iTaste.beer',
    title: 'iTaste.beer · Beer tasting, scored live',
    description: 'Live beer tasting with friends. Create a room, rate beers on your phone and watch the results on the big screen.',
    themeColor: '#1f5c3b',
    item: 'beer',
    items: 'beers',
    Item: 'Beer',
    Items: 'Beers',
    maker: 'brewery',
    Maker: 'Brewery',
    source: 'Untappd',
    detailPath: '/beer',
  },
  wine: {
    id: 'wine',
    site: 'itaste.wine',
    name: 'iTaste.wine',
    title: 'iTaste.wine · Wine tasting, scored live',
    description: 'Host a wine tasting with friends. Pick bottles from millions of wines, everyone scores on their phone and the big screen reveals the winner.',
    themeColor: '#6e1f30',
    item: 'wine',
    items: 'wines',
    Item: 'Wine',
    Items: 'Wines',
    maker: 'winery',
    Maker: 'Winery',
    source: 'Vivino',
    detailPath: '/wine',
  },
}

const STORAGE_KEY = 'itaste.brand'

const isBrandId = (value: string | null): value is BrandId => value === 'beer' || value === 'wine'

export function detectBrand(hostname: string, search: string, stored: string | null): BrandId {
  const param = new URLSearchParams(search).get('brand')
  if (isBrandId(param)) {
    return param
  }
  if (hostname.endsWith('itaste.wine')) {
    return 'wine'
  }
  if (hostname.endsWith('itaste.beer')) {
    return 'beer'
  }
  return isBrandId(stored) ? stored : 'beer'
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function currentBrand(): BrandId {
  if (typeof window === 'undefined') {
    return 'beer'
  }
  const id = detectBrand(window.location.hostname, window.location.search, readStored())
  const param = new URLSearchParams(window.location.search).get('brand')
  if (isBrandId(param)) {
    try {
      localStorage.setItem(STORAGE_KEY, param)
    } catch {
      // private mode, the override just lasts for this page
    }
  }
  return id
}

export const brand: Brand = BRANDS[currentBrand()]
export const isWine = brand.id === 'wine'

const BEER_FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;0,800;0,900;1,700&family=Uncial+Antiqua&family=Caveat:wght@500;700&display=swap'
const WINE_FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap'

/** Puts the brand on the document: theme attribute, title, meta tags, fonts and icon */
export function applyBrand(): void {
  const root = document.documentElement
  root.dataset.brand = brand.id
  document.title = brand.title
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', brand.themeColor)
  document.querySelector('meta[name="description"]')?.setAttribute('content', brand.description)
  const font = document.createElement('link')
  font.rel = 'stylesheet'
  font.href = isWine ? WINE_FONTS : BEER_FONTS
  document.head.appendChild(font)
  if (!isWine) {
    return
  }
  for (const icon of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]')) {
    icon.href = icon.rel === 'icon' ? '/wine/favicon.svg' : '/wine/apple-touch-icon.png'
    if (icon.rel === 'icon') {
      icon.type = 'image/svg+xml'
    }
  }
}
