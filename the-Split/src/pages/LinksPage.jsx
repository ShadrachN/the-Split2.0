import { useState } from 'react'
import { Link } from 'react-router-dom'
import usePageTitle from '../usePageTitle.js'

// The official results sites we accept links from.
const sites = [
  { name: 'TFRRS', domain: 'tfrrs.org' },
  { name: 'MileSplit', domain: 'milesplit.com' },
  { name: 'Athletic.net', domain: 'athletic.net' },
]

// Returns the site name if the link is from one of the sites above, otherwise null.
function getSiteName(link) {
  if (!link.startsWith('https://') && !link.startsWith('http://')) return null
  for (const site of sites) {
    if (link.includes(site.domain + '/')) return site.name
  }
  return null
}

export default function LinksPage({ links, addLink, removeLink, user }) {
  usePageTitle('Official results')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const siteName = getSiteName(url.trim())

    if (siteName === null) {
      setMessage('')
      setError('That link doesn’t look right yet. Paste the full profile link from TFRRS, MileSplit, or Athletic.net.')
      return
    }

    addLink({ site: siteName, url: url.trim() })
    setUrl('')
    setError('')
    setMessage(`Your ${siteName} profile is saved.`)
  }

  return (
    <div className="narrow">
      <h1>Official results</h1>
      <p>Keep your official athlete profiles handy and compare them with the results you log here.</p>
      {user ? (
        <p className="hint">These links are saved to {user.name}'s profile.</p>
      ) : (
        <p className="hint">
          You’re using Splits as a guest. <Link to="/sign-up">Create an account</Link> or <Link to="/sign-in">sign in</Link> to
          keep these links with your profile on this device.
        </p>
      )}

      <div className="card">
        <h2>Your saved profiles</h2>
        {links.length === 0 && <p>No profiles saved yet. Add one below and it’ll be here next time.</p>}
        <ul className="link-list">
          {links.map((link) => (
            <li key={link.id}>
              <a href={link.url} target="_blank" rel="noreferrer">Open your {link.site} profile</a>
              <button className="button secondary" onClick={() => removeLink(link.id)}
                aria-label={`Remove ${link.site} link`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        {message && <p className="success" role="status">{message}</p>}
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <h2>Add a link</h2>
        <label htmlFor="url">Profile URL</label>
        <p className="hint">Paste a link from TFRRS, MileSplit, or Athletic.net.</p>
        <input id="url" type="url" placeholder="https://" value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'url-error' : undefined} />
        {error && <p className="error" id="url-error" role="alert">{error}</p>}

        <div className="button-row">
          <button type="submit" className="button">Save profile</button>
        </div>
      </form>
    </div>
  )
}
