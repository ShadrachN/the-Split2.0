import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { checkSignIn } from '../accounts.js'
import usePageTitle from '../usePageTitle.js'

// Optional sign in with the email and password from Sign up.
export default function SignInPage({ user, onSignIn }) {
  usePageTitle('Sign in')
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [checking, setChecking] = useState(false)

  const fieldRefs = { email: useRef(null), password: useRef(null) }

  async function handleSubmit(e) {
    e.preventDefault()

    const newErrors = {}
    if (email.trim() === '') newErrors.email = 'Add the email you signed up with.'
    if (password === '') newErrors.password = 'Enter your password to continue.'

    const problemFields = Object.keys(newErrors)
    if (problemFields.length > 0) {
      setErrors(newErrors)
      fieldRefs[problemFields[0]].current.focus()
      return
    }

    setErrors({})
    setChecking(true)
    try {
      const signedIn = await checkSignIn(email, password)
      if (!signedIn) {
        // Don't say which one was wrong, so nobody can test which emails have accounts
        setErrors({ form: 'Those details don’t match an account saved in this browser. Try again or create an account.' })
        setChecking(false)
        fieldRefs.password.current.focus()
        return
      }
      onSignIn(signedIn)
      navigate('/')
    } catch (err) {
      setErrors({ form: err.message })
      setChecking(false)
    }
  }

  function describe(name) {
    return errors[name]
      ? { 'aria-invalid': true, 'aria-describedby': `${name}-error` }
      : {}
  }

  return (
    <div className="narrow">
      <h1>Sign in</h1>
      <p>Sign in to pick up where you left off on this device. You can also keep using Splits as a guest.</p>

      {user && (
        <p className="card">
          You’re signed in as <strong>{user.name}</strong>. Signing in with a different account will switch profiles.
        </p>
      )}

      <form className="card" onSubmit={handleSubmit} noValidate>
        {errors.form && <p className="error" role="alert">{errors.form}</p>}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} ref={fieldRefs.email}
          onChange={(e) => setEmail(e.target.value)} {...describe('email')} />
        {errors.email && <p className="error" id="email-error">{errors.email}</p>}

        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} ref={fieldRefs.password}
          onChange={(e) => setPassword(e.target.value)} {...describe('password')} />
        {errors.password && <p className="error" id="password-error">{errors.password}</p>}

        <div className="button-row">
          <button type="submit" className="button" disabled={checking}>
            {checking ? 'Signing in…' : 'Sign in'}
          </button>
          <Link to="/" className="button secondary">Keep going as a guest</Link>
        </div>
      </form>

      <p>New to Splits? <Link to="/sign-up">Create an account</Link></p>
    </div>
  )
}
