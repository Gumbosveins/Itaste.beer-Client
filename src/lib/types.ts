// Shapes returned by the ItbApi (camelCase JSON from ASP.NET Core)

export interface ApiResult {
  status: number
  message: string
}

export interface ReviewType {
  id: number
  reviewId: number
  displayOrder: number
  name: string
  maxValue: number
  abbr: string
}

export interface ReviewPart {
  id: number
  displayOrder: number
  reviewTypeId: number
  score: number
}

export interface BeverageReview {
  id: number
  username: string
  userId: string
  beverageId: number
  totalScore: number
  parts: ReviewPart[] | null
  comment: string | null
  notes?: string[]
  includeInCalculations: boolean
}

/** Wine details from Vivino; null for beers */
export interface WineInfo {
  vintage: string | null
  region: string
  country: string
  grapes: string
  rating: number
  ratingsCount: number
}

export interface CategoryResult {
  reviewTypeId: number
  score: number
  name: string
  abbr: string
}

export interface ReviewResults extends ApiResult {
  totalScore: number
  partResults: CategoryResult[] | null
}

interface BeverageBase {
  id: number
  beverageId: number
  displayOrder: number
  name: string
  manufacturer: string
  alcoholPercentage: number
  groupName: string
  typeName: string
  isLocked: boolean
  imageUrlSm: string | null
  imageUrlMed: string | null
  ibu: number
  wine?: WineInfo | null
}

export interface DashboardBeverage extends BeverageBase {
  desc: string | null
  reviews: BeverageReview[]
  reviewFinished: boolean
  results: ReviewResults
}

export interface DashboardUser {
  id: string
  username: string
}

export interface Dashboard extends ApiResult {
  code: string
  owner: string
  name: string
  pin: number
  isBlind: boolean
  blindRevealCode: string | null
  beverages: DashboardBeverage[]
  reviewTypes: ReviewType[]
  users: DashboardUser[]
}

export interface UserBeverage extends BeverageBase {
  review: BeverageReview
  finalScore: number
  reviewFinished?: boolean
}

export interface UserRoom extends ApiResult {
  code: string
  name: string
  isBlind: boolean
  reviewTypes: ReviewType[]
  beverages: UserBeverage[]
}

export interface Brewery {
  id: number
  name: string
  lable: string | null
}

export interface Beer {
  id: number
  name: string
  lableSM: string | null
  lableMed: string | null
  ibu: number
  percent: number
  description: string | null
  untappedRating: number
  brewery: Brewery
  type: string
  wine?: WineInfo | null
}

export interface WineVintage {
  id: number
  year: string
  rating: number
  ratingsCount: number
}

/** A wine from a Vivino search; a vintage must be picked before it can be added */
export interface WineSearchResult {
  wineId: number
  name: string
  winery: string
  type: string
  style: string
  region: string
  country: string
  grapes: string
  alcohol: number
  rating: number
  ratingsCount: number
  image: string | null
  description: string | null
  vintages: WineVintage[]
}

export interface ReviewTypeOption {
  id: number
  name: string
  isNew: boolean
}

export interface CreateRoomResult extends ApiResult {
  roomCode: string
}

export interface JoinRoomResult extends ApiResult {
  userId: string
}

export interface NewUserJoinedEvent {
  username: string
  userId: string
}

export interface FinalScoreEvent {
  beerId: number
  finalScore: number
}

export interface TopBeer {
  id: number
  name: string
  brewery: string
  style: string
  styleFamily: string
  label: string | null
  average: number
  topScore: number
  ratings: number
  tasters: number
  tastings: number
}

export interface TopBeers {
  minRatings: number
  totals: { beers: number; ratings: number; tastings: number }
  beers: TopBeer[]
}

export type StatsPeriod = 'all' | 'year' | 'month'
export type StatsSort = 'rating' | 'tasted'
export type StatsDrink = 'beer' | 'wine'

export interface BeerStats {
  beer: TopBeer
  rank: number | null
  styleRank: number | null
  rankedCount: number
  minRatings: number
  categories: { name: string; average: number; ratings: number }[]
  histogram: number[]
  wine: WineInfo | null
  description: string | null
  notes: { note: string; count: number }[]
}
