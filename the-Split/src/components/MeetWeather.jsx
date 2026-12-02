import { useEffect, useState } from 'react'
import { getMeetWeather } from '../weather.js'

// "2026-05-02" -> "Saturday, May 2, 2026" (read as a calendar day, no time zone shift)
function longDate(dateText) {
  const [y, m, d] = dateText.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  })
}

// Shows the weather on the day of a meet. Has three states:
// loading (skeleton), error (with a "Try again" button) and loaded.
export default function MeetWeather({ city, date, windLimited }) {
  const [weather, setWeather] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false // ignore the answer if the user already left the page
    setLoading(true)
    setError('')

    getMeetWeather(city, date)
      .then((data) => { if (!cancelled) setWeather(data) })
      .catch((err) => {
        if (cancelled) return
        setError(err.name === 'AbortError' ? 'The weather lookup is taking a while. Give it another try.' : err.message)
      })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [city, date, attempt])

  // The strongest wind number we have, for the wind-aided note
  const windForNote = weather ? Number(weather.fastWindMs ?? weather.avgWindMs ?? 0) : 0

  return (
    <section className="card weather" aria-live="polite" aria-busy={loading}>
      <h2>Meet-day weather</h2>

      {loading && (
        <div className="skeleton-group">
          <p className="visually-hidden">Loading the weather for {city}…</p>
          <div className="skeleton" aria-hidden="true"></div>
          <div className="skeleton short" aria-hidden="true"></div>
        </div>
      )}

      {!loading && error && (
        <>
          <p className="error" role="alert">{error}</p>
          <button className="button secondary" onClick={() => setAttempt(attempt + 1)}>
            Try again
          </button>
        </>
      )}

      {!loading && !error && weather && (
        <>
          <p className="weather-place">{weather.place}</p>
          <p className="weather-date">{longDate(date)}</p>
          <dl className="weather-stats">
            <div><dt>High</dt><dd>{weather.highF}°F</dd></div>
            {weather.lowF !== null && <div><dt>Low</dt><dd>{weather.lowF}°F</dd></div>}
            {weather.rainIn !== null && <div><dt>Rain</dt><dd>{weather.rainIn} in</dd></div>}
            {weather.avgWindMs !== null && <div><dt>Average wind</dt><dd>{weather.avgWindMs} m/s</dd></div>}
            {weather.fastWindMs !== null && <div><dt>Strongest wind</dt><dd>{weather.fastWindMs} m/s</dd></div>}
          </dl>
          {windLimited && windForNote > 2 && (
            <p className="hint">
              It was breezy. A tailwind over 2.0 m/s can make a mark wind-aided in this event,
              so check the official reading for your race.
            </p>
          )}

          {weather.source === 'noaa' ? (
            <p className="source">
              <span className="source-badge">Recorded</span>
              Recorded at the {weather.stationName} weather station
              {weather.stationMiles !== null && `, ${weather.stationMiles} mi away`}.
              {weather.windStationName && (
                ` Wind from the ${weather.windStationName} station` +
                (weather.windStationMiles !== null ? `, ${weather.windStationMiles} mi away.` : '.')
              )}{' '}
              Data from{' '}
              <a href="https://www.ncei.noaa.gov/" target="_blank" rel="noreferrer">NOAA NCEI</a>.
            </p>
          ) : (
            <p className="source">
              <span className="source-badge estimate">Estimate</span>
              No station readings for this day yet, so this is a weather-model estimate for the meet location from{' '}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>.
            </p>
          )}
        </>
      )}
    </section>
  )
}
