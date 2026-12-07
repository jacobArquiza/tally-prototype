import { firstName } from '../lib/money'
import { useTally } from '../state/TallyContext'
import { Avatar } from '../components/Avatar'
import { Button } from '../components/Button'
import { IconCopy } from '../components/Icons'
import { TopBar } from '../components/TopBar'

export function ShareScreen({ eventId }: { eventId: string }) {
  const tally = useTally()
  const event = tally.eventById(eventId)
  if (!event) {
    return (
      <div className="screen">
        <TopBar title="Share" onBack={tally.back} />
        <div className="screen-scroll">
          <div className="empty">This event is no longer here.</div>
        </div>
      </div>
    )
  }
  const link = tally.linkFor(event)
  const guests = event.participantIds.filter((id) => id !== tally.ownerId)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${link}`)
      tally.showToast('Link copied')
    } catch {
      tally.showToast(link)
    }
  }

  return (
    <div className="screen">
      <TopBar title="Share event" onBack={tally.back} />
      <div className="screen-scroll">
        <h2 className="quiet-title">Anyone at the table can open this. No account, no download.</h2>
        <button type="button" className="link-card" onClick={copy}>
          <span>
            <span className="eyebrow">Invitation link</span>
            <span className="link-url">{link}</span>
          </span>
          <IconCopy />
        </button>
        <p className="muted">They see their own balance, the original Korean and the English, and a way to pay you with an app they already have.</p>

        <div className="section-head">
          <h3>Preview the link</h3>
        </div>
        <div className="stack">
          {guests.map((id) => {
            const person = tally.person(id)
            if (!person) return null
            return (
              <button
                key={id}
                type="button"
                className="select-row"
                onClick={() => {
                  tally.setViewer(person.id)
                  tally.push({ name: 'guest', eventId: event.id })
                }}
              >
                <span className="row-with-avatar">
                  <Avatar person={person} size={42} />
                  <span>
                    <span className="list-title">{person.name}</span>
                    <span className="list-sub">
                      Opens in {person.currency}
                      {person.country ? ` · ${person.country}` : ''}
                    </span>
                  </span>
                </span>
                <span className="check">View</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="screen-footer">
        <Button full onClick={copy}>
          Copy link
        </Button>
        {guests[0] && (
          <Button
            full
            variant="secondary"
            onClick={() => {
              tally.setViewer(guests[0])
              tally.push({ name: 'guest', eventId: event.id })
            }}
          >
            Preview as {firstName(tally.person(guests[0])?.name ?? 'guest')}
          </Button>
        )}
      </div>
    </div>
  )
}
