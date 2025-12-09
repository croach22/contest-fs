import { useEffect, useRef } from "react"

/**
 * Adds a link preload hint to the document head
 * This tells the browser to prioritize fetching this resource
 */
const addLinkPreload = (url: string): HTMLLinkElement => {
  const link = document.createElement("link")
  link.rel = "preload"
  link.as = "video"
  link.href = url
  link.setAttribute("data-prefetch", "true")
  document.head.appendChild(link)
  return link
}

/**
 * Removes a link preload hint
 */
const removeLinkPreload = (link: HTMLLinkElement): void => {
  try {
    document.head.removeChild(link)
  } catch {
    // Link might already be removed
  }
}

/**
 * Hook to add link preload hints for video assets
 * This runs in addition to the fetch prefetch for maximum browser optimization
 */
export const useLinkPreload = (
  url: string | null,
  isActive: boolean,
): void => {
  const linkRef = useRef<HTMLLinkElement | null>(null)

  useEffect(() => {
    if (!url || !isActive) {
      return
    }

    // Add preload hint
    linkRef.current = addLinkPreload(url)

    // Cleanup on unmount
    return () => {
      if (linkRef.current) {
        removeLinkPreload(linkRef.current)
        linkRef.current = null
      }
    }
  }, [url, isActive])
}

