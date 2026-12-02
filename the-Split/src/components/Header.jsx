import { Link, NavLink, useNavigate } from 'react-router-dom'

export default function Header({ user, onSignOut }) {
  const navigate = useNavigate()

  function handleSignOut() {
    onSignOut()
    navigate('/')
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand">Splits</Link>
        <nav aria-label="Main">
          <NavLink to="/" end className="nav-link">Events</NavLink>
          <NavLink to="/links" className="nav-link">Official results</NavLink>
          {user ? (
            <span className="account">
              <span className="account-name">{user.name}</span>
              <button type="button" className="nav-button" onClick={handleSignOut}>
                Sign out
              </button>
            </span>
          ) : (
            <>
              <NavLink to="/sign-in" className="nav-link">Sign in</NavLink>
              <NavLink to="/sign-up" className="nav-link">Sign up</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
