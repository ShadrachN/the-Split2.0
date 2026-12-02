import { useEffect } from 'react'

// Sets the browser tab title so screen reader users hear which page they are on.
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title + ' | Splits'
  }, [title])
}
