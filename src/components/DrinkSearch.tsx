import { BeerSearch } from './BeerSearch'
import { WineSearch } from './WineSearch'
import { isWine } from '../lib/brand'

/** Untappd search on itaste.beer, Vivino search on itaste.wine */
export const DrinkSearch = isWine ? WineSearch : BeerSearch
