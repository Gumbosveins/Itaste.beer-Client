import type { SelectedCategory } from '../components/CategoryPicker'
import type { Beer, DashboardBeverage, ReviewTypeOption } from './types'

/** A sensible starting point so a host can finish setup without touching categories. Weights sum to 100. */
export const DEFAULT_CATEGORIES: readonly (readonly [name: string, weight: number])[] = [
  ['Taste', 40],
  ['Smell / Aroma', 20],
  ['Look in Glass', 15],
  ['Mouthfeel', 15],
  ['After Taste', 10],
]

/** The wine set reuses the same categories, weighted the way a wine judge would: nose and palate first */
export const WINE_CATEGORIES: readonly (readonly [name: string, weight: number])[] = [
  ['Smell / Aroma', 25],
  ['Taste', 35],
  ['After Taste', 20],
  ['Look in Glass', 10],
  ['Mouthfeel', 10],
]

/** Default categories matched by name; empty if any is missing, so we never preselect a set that does not add up to 100 */
export function defaultCategories(
  options: ReviewTypeOption[],
  defaults: readonly (readonly [name: string, weight: number])[] = DEFAULT_CATEGORIES,
): SelectedCategory[] {
  const picked = defaults.map(([name, weight]) => {
    const option = options.find((o) => o.name.toLocaleLowerCase() === name.toLocaleLowerCase())
    return option ? { key: `t${option.id}`, id: option.id, name: option.name, abbr: '', maxValue: String(weight), isNew: false } : null
  })
  return picked.every((c) => c !== null) ? (picked as SelectedCategory[]) : []
}

/** Beers already saved to the room, in tasting order, shaped like search results */
export function savedBeers(beverages: DashboardBeverage[]): Beer[] {
  return [...beverages]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((b) => ({
      id: b.beverageId,
      name: b.name,
      lableSM: b.imageUrlSm,
      lableMed: b.imageUrlMed,
      ibu: b.ibu,
      percent: b.alcoholPercentage,
      description: b.desc,
      untappedRating: 0,
      brewery: { id: 0, name: b.manufacturer, lable: null },
      type: b.typeName,
      wine: b.wine ?? null,
    }))
}
