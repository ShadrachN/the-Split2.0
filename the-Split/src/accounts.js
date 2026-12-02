// Accounts for the optional sign up / sign in.
// They are stored in this browser only (localStorage). Passwords are never stored:
// we keep a random "salt" and a SHA-256 hash of salt + password, and compare hashes.
// This keeps athletes' results apart on a shared device. It is NOT server-side security.

const ACCOUNTS_KEY = 'splits-accounts'

function loadAccounts() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

// Turns bytes into a hex string like "3fa9..."
function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password, salt) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('This browser can’t create profiles on this page. Try the secure https:// address.')
  }
  const data = new TextEncoder().encode(salt + password)
  return toHex(await window.crypto.subtle.digest('SHA-256', data))
}

export function normalizeEmail(email) {
  return email.trim().toLowerCase()
}

export function emailTaken(email) {
  return loadAccounts().some((account) => account.email === normalizeEmail(email))
}

// Saves a new account and returns the signed-in user { name, email }.
export async function createAccount(name, email, password) {
  if (emailTaken(email)) throw new Error('There’s already an account with this email in this browser. Try signing in.')
  const salt = toHex(window.crypto.getRandomValues(new Uint8Array(16)))
  const hash = await hashPassword(password, salt)
  const account = { name: name, email: normalizeEmail(email), salt: salt, hash: hash }
  try {
    saveAccounts([...loadAccounts(), account])
  } catch {
    throw new Error('Splits couldn’t save your profile in this browser. Check that site data is allowed, then try again.')
  }
  return { name: account.name, email: account.email }
}

// Returns the user { name, email } if the email and password match, otherwise null.
export async function checkSignIn(email, password) {
  const account = loadAccounts().find((a) => a.email === normalizeEmail(email))
  if (!account) return null
  const hash = await hashPassword(password, account.salt)
  return hash === account.hash ? { name: account.name, email: account.email } : null
}
