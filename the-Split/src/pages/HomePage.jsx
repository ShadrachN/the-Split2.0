import { Link } from 'react-router-dom'
import { events, getPR, formatMark } from '../data.js'
import usePageTitle from '../usePageTitle.js'

// First screen: pick an event.
export default function HomePage({ results, user }) {
  usePageTitle('Events')
  return (
    <div>
      <h1>{user ? `${user.name.split(' ')[0]}'s 2026 season` : 'Your 2026 season'}</h1>
      <p>Choose an event to see your best mark, follow your progress, or add a result.</p>
      {!user && (
        <p className="hint">
          You're using Splits as a guest, so your results stay in this browser. <Link to="/sign-up">Create an account</Link> or{' '}
          <Link to="/sign-in">sign in</Link> to keep a separate profile on this device.
        </p>
      )}

      <div className="event-grid">
        {events.map((event) => {
          const eventResults = results.filter((r) => r.eventId === event.id)
          const pr = getPR(event, eventResults)

          return (
            <div className="card" key={event.id}>
              <h2>
                <Link to={`/events/${event.id}`}>{event.name}</Link>
              </h2>
              <p>{pr ? 'Your best: ' + formatMark(event, pr.value) : 'No marks yet'}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
