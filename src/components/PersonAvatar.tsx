import { personName, type Person } from '../lib/friends'

/** Profile picture, or the first letter of the name */
export function PersonAvatar({ person, small = false }: { person: Pick<Person, 'name' | 'avatarUrl'>; small?: boolean }) {
  const size = small ? 'h-8 w-8 text-sm' : 'h-11 w-11 text-lg'
  return person.avatarUrl ? (
    <img src={person.avatarUrl} alt="" referrerPolicy="no-referrer" className={`${size} shrink-0 rounded-full`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-pink font-serif text-white`} aria-hidden>
      {personName(person).slice(0, 1).toUpperCase()}
    </span>
  )
}
