/** Notes a taster can tick on itaste.wine. Kept in sync with TastingNotes.All in the API. */
export const TASTING_NOTES: readonly string[] = [
  'Cherry', 'Blackcurrant', 'Plum', 'Citrus', 'Apple', 'Tropical',
  'Oak', 'Vanilla', 'Leather', 'Tobacco', 'Pepper', 'Floral',
  'Earthy', 'Honey', 'Butter', 'Mineral',
]

export const MAX_NOTES = 10

/** Adds or removes a note without mutating the list; ignores adds beyond the limit */
export function toggleNote(notes: readonly string[], note: string): string[] {
  if (notes.includes(note)) {
    return notes.filter((n) => n !== note)
  }
  return notes.length >= MAX_NOTES ? [...notes] : [...notes, note]
}
