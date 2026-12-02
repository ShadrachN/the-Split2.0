import { formatMark, formatDate } from '../data.js'

// Table of every result, newest first. The PR row is bold.
export default function ResultsList({ event, results, prId, onDelete }) {
  const newestFirst = [...results].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <table className="results">
      <caption className="visually-hidden">{event.name} results, newest first</caption>
      <thead>
        <tr>
          <th>Date</th>
          <th>Meet</th>
          <th>Mark</th>
          <th><span className="visually-hidden">Remove</span></th>
        </tr>
      </thead>
      <tbody>
        {newestFirst.map((result) => (
          <tr key={result.id} className={result.id === prId ? 'pr-row' : ''}>
            <td>{formatDate(result.date)}</td>
            <td>{result.meet}</td>
            <td>
              {formatMark(event, result.value)}
              {result.id === prId && <span className="badge">PR</span>}
            </td>
            <td className="actions">
              <button
                type="button"
                className="button secondary small"
                onClick={() => onDelete(result)}
                aria-label={`Remove ${formatMark(event, result.value)} from ${result.meet}, ${formatDate(result.date)}`}
              >
                Remove
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
