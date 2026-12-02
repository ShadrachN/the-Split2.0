import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getEvent, parseMark, today } from '../data.js'
import usePageTitle from '../usePageTitle.js'
import NotFoundPage from './NotFoundPage.jsx'

// Form to add a new result.
export default function LogResultPage({ addResult }) {
  const { eventId } = useParams()
  const event = getEvent(eventId)
  const navigate = useNavigate()
  usePageTitle(event ? `Log a ${event.name} result` : 'Page not found')

  const [date, setDate] = useState('')
  const [meet, setMeet] = useState('')
  const [city, setCity] = useState('')
  const [mark, setMark] = useState('')
  const [errors, setErrors] = useState({})

  // So we can move the cursor to the first field that has a problem
  const fieldRefs = { date: useRef(null), meet: useRef(null), city: useRef(null), mark: useRef(null) }

  if (!event) return <NotFoundPage />

  function handleSubmit(e) {
    e.preventDefault()

    // Check each field and collect any problems
    const newErrors = {}
    if (date === '') {
      newErrors.date = 'Choose the date of your meet.'
    } else if (date > today()) {
      newErrors.date = 'Meet dates can’t be in the future.'
    }
    if (meet.trim() === '') {
      newErrors.meet = 'Add the name of the meet.'
    }
    const cityParts = city.split(',').map((part) => part.trim())
    if (city.trim() === '') {
      newErrors.city = 'Add the city and state, like Rock Hill, SC.'
    } else if (cityParts.length < 2 || cityParts[0] === '' || cityParts[1] === '') {
      newErrors.city = 'Add the state after a comma (for example, Greenville, SC) so we find the right city.'
    }
    const value = parseMark(event, mark)
    if (value === null) {
      newErrors.mark = event.type === 'time'
        ? 'Enter a time like 12.84 or 1:02.40.'
        : 'Enter a distance in meters, like 6.45.'
    }

    // If something is wrong, show the errors, jump to the first one and stop here
    const problemFields = Object.keys(newErrors)
    if (problemFields.length > 0) {
      setErrors(newErrors)
      fieldRefs[problemFields[0]].current.focus()
      return
    }

    // Everything is good: save it and go to the "saved" screen
    const id = addResult({
      eventId: event.id,
      date: date,
      meet: meet.trim(),
      city: city.trim(),
      value: value,
    })
    navigate(`/events/${event.id}/saved?result=${id}`)
  }

  // Extra attributes so screen readers read the error with the field
  function errorProps(name) {
    return errors[name]
      ? { 'aria-invalid': true, 'aria-describedby': `${name}-error` }
      : {}
  }

  return (
    <div className="narrow">
      <h1>Add a {event.name} result</h1>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <label htmlFor="date">Meet date</label>
        <input id="date" type="date" max={today()} value={date} ref={fieldRefs.date}
          onChange={(e) => setDate(e.target.value)} {...errorProps('date')} />
        {errors.date && <p className="error" id="date-error">{errors.date}</p>}

        <label htmlFor="meet">Meet name</label>
        <input id="meet" type="text" value={meet} ref={fieldRefs.meet}
          onChange={(e) => setMeet(e.target.value)} {...errorProps('meet')} />
        {errors.meet && <p className="error" id="meet-error">{errors.meet}</p>}

        <label htmlFor="city">Meet location</label>
        <p className="hint" id="city-hint">City and state, like Greenville, SC. We’ll use it to look up the weather that day.</p>
        <input id="city" type="text" autoComplete="address-level2" value={city} ref={fieldRefs.city}
          onChange={(e) => setCity(e.target.value)}
          aria-describedby={errors.city ? 'city-hint city-error' : 'city-hint'}
          aria-invalid={errors.city ? true : undefined} />
        {errors.city && <p className="error" id="city-error">{errors.city}</p>}

        <label htmlFor="mark">{event.type === 'time' ? 'Time' : 'Distance'}</label>
        <p className="hint" id="mark-hint">{event.hint}</p>
        <input id="mark" type="text" inputMode="decimal" value={mark} ref={fieldRefs.mark}
          onChange={(e) => setMark(e.target.value)}
          aria-describedby={errors.mark ? 'mark-hint mark-error' : 'mark-hint'}
          aria-invalid={errors.mark ? true : undefined} />
        {errors.mark && <p className="error" id="mark-error">{errors.mark}</p>}

        <div className="button-row">
          <button type="submit" className="button">Save result</button>
          <Link to={`/events/${event.id}`} className="button secondary">Go back</Link>
        </div>
      </form>
    </div>
  )
}
