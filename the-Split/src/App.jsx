import { useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header.jsx'
import HomePage from './pages/HomePage.jsx'
import EventPage from './pages/EventPage.jsx'
import LogResultPage from './pages/LogResultPage.jsx'
import ResultSavedPage from './pages/ResultSavedPage.jsx'
import LinksPage from './pages/LinksPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import SignInPage from './pages/SignInPage.jsx'
import SignUpPage from './pages/SignUpPage.jsx'

// Read a saved list from the browser (localStorage). Returns [] if there is
// nothing saved yet or the saved text is broken.
function loadList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function saveList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Storage can be full or blocked (private mode). The app still works for this visit.
  }
}

// Who is signed in on this browser: { name, email }, or null for a guest.
function loadUser() {
  try {
    const saved = JSON.parse(localStorage.getItem('splits-user'))
    return saved && saved.email ? saved : null
  } catch {
    return null
  }
}

// Each account gets its own saved lists. Guests use the plain keys.
// "Shadrach@example.com" -> "splits-results:Shadrach@example.com"
function storageKey(list, user) {
  if (!user) return 'splits-' + list
  return 'splits-' + list + ':' + user.email
}

export default function App() {
  // Signing in is optional. Anyone can use the app as a guest.
  const [user, setUser] = useState(loadUser)

  // All the results and links live here and get passed down to the pages.
  // They are saved in the browser so they are still there after a refresh.
  const [results, setResults] = useState(() => loadList(storageKey('results', user)))
  const [links, setLinks] = useState(() => loadList(storageKey('links', user)))

  useEffect(() => saveList(storageKey('results', user), results), [results, user])
  useEffect(() => saveList(storageKey('links', user), links), [links, user])

  // Switch to another account's results (null = back to guest)
  function switchUser(newUser) {
    setUser(newUser)
    setResults(loadList(storageKey('results', newUser)))
    setLinks(loadList(storageKey('links', newUser)))
    try {
      if (newUser === null) localStorage.removeItem('splits-user')
      else localStorage.setItem('splits-user', JSON.stringify(newUser))
    } catch {
      // Storage blocked: the sign-in still works until the tab closes.
    }
  }

  function addResult(result) {
    const newResult = { ...result, id: Date.now() }
    setResults([...results, newResult])
    return newResult.id
  }

  function deleteResult(id) {
    setResults(results.filter((result) => result.id !== id))
  }

  // Put a deleted result back (for "Undo")
  function restoreResult(result) {
    setResults((current) => [...current, result])
  }

  function addLink(link) {
    setLinks([...links, { ...link, id: Date.now() }])
  }

  function removeLink(id) {
    setLinks(links.filter((link) => link.id !== id))
  }

  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <Header user={user} onSignOut={() => switchUser(null)} />
      <main className="page" id="main" tabIndex="-1">
        <Routes>
          <Route path="/" element={<HomePage results={results} user={user} />} />
          <Route path="/sign-in" element={<SignInPage user={user} onSignIn={switchUser} />} />
          <Route path="/sign-up" element={<SignUpPage onSignIn={switchUser} />} />
          <Route
            path="/events/:eventId"
            element={<EventPage results={results} deleteResult={deleteResult} restoreResult={restoreResult} />}
          />
          <Route path="/events/:eventId/log" element={<LogResultPage addResult={addResult} />} />
          <Route path="/events/:eventId/saved" element={<ResultSavedPage results={results} />} />
          <Route
            path="/links"
            element={<LinksPage links={links} addLink={addLink} removeLink={removeLink} user={user} />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}
