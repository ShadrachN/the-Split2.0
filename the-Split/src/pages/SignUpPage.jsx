import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createAccount, emailTaken } from '../accounts.js'
import usePageTitle from '../usePageTitle.js'

// Letters (any language), spaces, apostrophes, hyphens and periods. Must start with a letter.
const NAME_PATTERN = /^\p{L}[\p{L} .'-]*$/u
// Something@something.something, with no spaces
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Optional sign up. Creates an account on this device so your results stay separate.
export default function SignUpPage({ onSignIn }) {
  usePageTitle('Sign up')
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const fieldRefs = { name: useRef(null), email: useRef(null), password: useRef(null), confirm: useRef(null) }

  async function handleSubmit(e) {
    e.preventDefault()
    const cleanName = name.trim().replace(/\s+/g, ' ')

    // Check each field and collect any problems
    const newErrors = {}
    if (cleanName === '') newErrors.name = 'Add your name.'
    else if (cleanName.length < 2) newErrors.name = 'Your name needs at least two letters.'
    else if (cleanName.length > 40) newErrors.name = 'Keep your name under 40 characters, please.'
    else if (!NAME_PATTERN.test(cleanName)) newErrors.name = 'Use letters, spaces, hyphens, or apostrophes for your name.'

    if (email.trim() === '') newErrors.email = 'Add your email address.'
    else if (!EMAIL_PATTERN.test(email.trim())) newErrors.email = 'That email doesn’t look quite right. Try name@example.com.'
    else if (emailTaken(email)) newErrors.email = 'There’s already an account with this email in this browser. Try signing in.'

    if (password === '') newErrors.password = 'Choose a password.'
    else if (password.length < 8) newErrors.password = 'Use at least 8 characters for your password.'
    else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      newErrors.password = 'Add at least one letter and one number to your password.'
    }

    if (confirm === '') newErrors.confirm = 'Type your password once more.'
    else if (confirm !== password) newErrors.confirm = 'Those passwords don’t match yet.'

    // If something is wrong, show the errors, jump to the first one and stop here
    const problemFields = Object.keys(newErrors)
    if (problemFields.length > 0) {
      setErrors(newErrors)
      fieldRefs[problemFields[0]].current.focus()
      return
    }

    setErrors({})
    setSaving(true)
    try {
      const user = await createAccount(cleanName, email, password)
      onSignIn(user)
      navigate('/')
    } catch (err) {
      setErrors({ form: err.message })
      setSaving(false)
    }
  }

  // Extra attributes so screen readers read the hint and error with the field
  function describe(name, hasHint) {
    const ids = []
    if (hasHint) ids.push(`${name}-hint`)
    if (errors[name]) ids.push(`${name}-error`)
    return {
      'aria-describedby': ids.length ? ids.join(' ') : undefined,
      'aria-invalid': errors[name] ? true : undefined,
    }
  }

  return (
    <div className="narrow">
      <h1>Sign up</h1>
      <p>Create a profile to keep your results separate from other athletes using this device. It’s optional—you can use Splits as a guest, too.</p>

      <form className="card" onSubmit={handleSubmit} noValidate>
        {errors.form && <p className="error" role="alert">{errors.form}</p>}

        <label htmlFor="name">Your name</label>
        <p className="hint" id="name-hint">First and last, like Jordan Ellis</p>
        <input id="name" type="text" autoComplete="name" value={name} ref={fieldRefs.name}
          onChange={(e) => setName(e.target.value)} {...describe('name', true)} />
        {errors.name && <p className="error" id="name-error">{errors.name}</p>}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} ref={fieldRefs.email}
          onChange={(e) => setEmail(e.target.value)} {...describe('email', false)} />
        {errors.email && <p className="error" id="email-error">{errors.email}</p>}

        <label htmlFor="password">Password</label>
        <p className="hint" id="password-hint">At least 8 characters, with a letter and a number</p>
        <input id="password" type="password" autoComplete="new-password" value={password} ref={fieldRefs.password}
          onChange={(e) => setPassword(e.target.value)} {...describe('password', true)} />
        {errors.password && <p className="error" id="password-error">{errors.password}</p>}

        <label htmlFor="confirm">Confirm password</label>
        <input id="confirm" type="password" autoComplete="new-password" value={confirm} ref={fieldRefs.confirm}
          onChange={(e) => setConfirm(e.target.value)} {...describe('confirm', false)} />
        {errors.confirm && <p className="error" id="confirm-error">{errors.confirm}</p>}

        <div className="button-row">
          <button type="submit" className="button" disabled={saving}>
            {saving ? 'Creating account…' : 'Create account'}
          </button>
          <Link to="/" className="button secondary">Keep going as a guest</Link>
        </div>
      </form>

      <p>Already have an account? <Link to="/sign-in">Sign in</Link></p>
      <p className="hint">Your profile stays in this browser, so it won’t follow you to another device. Splits doesn’t send your email or password to a server.</p>
    </div>
  )
}
