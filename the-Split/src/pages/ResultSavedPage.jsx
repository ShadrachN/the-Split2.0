import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getEvent, getPR, isBetter, formatMark, sortBestFirst } from '../data.js'
import BibCard from '../components/BibCard.jsx'
import MeetWeather from '../components/MeetWeather.jsx'
import usePageTitle from '../usePageTitle.js'
import NotFoundPage from './NotFoundPage.jsx'

// Shown right after saving. Tells you if it was a new PR or not.
export default function ResultSavedPage({ results }) {
  const { eventId } = useParams()
  const [searchParams] = useSearchParams()
  const event = getEvent(eventId)
  const eventResults = event ? results.filter((r) => r.eventId === event.id) : []
  const result = eventResults.find((r) => String(r.id) === searchParams.get('result'))
  usePageTitle(result ? 'Result saved' : 'Result not found')

  if (!event) return <NotFoundPage />

  if (!result) {
    return (
      <div className="card">
        <h1>Result not found</h1>
        <p>It may have been saved in a different browser or removed from this one.</p>
        <Link to={`/events/${event.id}`} className="button">Back to {event.name}</Link>
      </div>
    )
  }

  // Compare against the best result from BEFORE this one
  const otherResults = eventResults.filter((r) => r.id !== result.id)
  const oldPR = getPR(event, otherResults)
  const isNewPR = oldPR === null || isBetter(event, result.value, oldPR.value)
  const unit = event.type === 'time' ? 'seconds' : 'meters'

  let message
  if (oldPR === null) {
    message = `Your first ${event.name} mark is on the board. Nice start!`
  } else if (isNewPR) {
    const gap = Math.abs(result.value - oldPR.value).toFixed(2)
    message = `You just beat your old best of ${formatMark(event, oldPR.value)} by ${gap} ${unit}. Great work!`
  } else if (result.value === oldPR.value) {
    message = `You matched your best of ${formatMark(event, oldPR.value)}.`
  } else {
    const gap = Math.abs(result.value - oldPR.value).toFixed(2)
    message = `Your best is still ${formatMark(event, oldPR.value)}—${gap} ${unit} ahead. Keep at it!`
  }

  // Where does this result rank this season? (1 = best)
  const rank = sortBestFirst(event, eventResults).findIndex((r) => r.id === result.id) + 1

  return (
    <div className="narrow">
      <h1>{isNewPR ? 'New personal best!' : 'Result saved'}</h1>

      {isNewPR ? (
        <BibCard event={event} result={result} label="New personal record" />
      ) : (
        <div className="card">
          <h2>{formatMark(event, result.value)} at {result.meet}</h2>
          <p>This is mark {rank} of {eventResults.length} in your season so far.</p>
        </div>
      )}

      <p className="message">{message}</p>

      {result.city && (
        <MeetWeather city={result.city} date={result.date} windLimited={event.windLimited} />
      )}

      <div className="button-row">
        <Link to={`/events/${event.id}`} className="button">See your {event.name} results</Link>
        <Link to={`/events/${event.id}/log`} className="button secondary">Add another</Link>
      </div>
    </div>
  )
}
