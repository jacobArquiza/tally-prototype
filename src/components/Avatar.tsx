import { cx, firstName, initials } from '../lib/money'
import type { Person } from '../types'

export function Avatar({ person, size = 40 }: { person: Person; size?: number }) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: person.color, fontSize: size < 32 ? 11 : 13 }}
      aria-hidden="true"
    >
      {initials(person.name)}
    </span>
  )
}

export function AvatarStack({ people, size = 28 }: { people: Person[]; size?: number }) {
  return (
    <span className="avatar-stack" aria-hidden="true">
      {people.slice(0, 4).map((person) => (
        <Avatar key={person.id} person={person} size={size} />
      ))}
    </span>
  )
}

export function PersonPill({
  person,
  caption,
  tone,
}: {
  person: Person
  caption: string
  tone?: 'owe' | 'owed' | 'settled' | 'muted'
}) {
  return (
    <div className="person-pill">
      <Avatar person={person} size={48} />
      <span className="person-pill-name">{firstName(person.name)}</span>
      <span className={cx('person-pill-caption', tone && `tone-${tone}`)}>{caption}</span>
    </div>
  )
}
