import { Link } from 'react-router-dom'
import usePageTitle from '../usePageTitle.js'

export default function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="card">
      <h1>We couldn’t find that page</h1>
      <p>That link may be out of date. Your events are still right here.</p>
      <Link to="/" className="button">Back to your events</Link>
    </div>
  )
}
