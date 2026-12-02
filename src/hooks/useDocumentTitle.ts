import { useEffect } from 'react'

export function useDocumentTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = pageTitle.includes('Not That Good Web')
      ? pageTitle
      : `${pageTitle} | Not That Good Web`
  }, [pageTitle])
}
