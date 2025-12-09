import { useEffect, useRef } from "react"
import { EditorStarterAsset } from "../assets/assets"

/**
 * Prefetches a video by making range requests to prime the browser cache
 * This fetches the first ~512KB which includes metadata and initial video data
 */
const prefetchVideo = async (url: string): Promise<void> => {
  // Check if already prefetched
  if (prefetchedUrls.has(url)) {
    return
  }

  try {
    // Fetch first 512KB - includes moov atom and initial mdat
    const response = await fetch(url, {
      headers: {
        Range: "bytes=0-524287", // 512KB
      },
      mode: "cors",
      credentials: "omit",
    })

    if (!response.ok) {
      throw new Error(`Prefetch failed: ${response.status}`)
    }

    // Read the response to complete the request (browser will cache it)
    await response.blob()

    prefetchedUrls.add(url)
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn("Failed to prefetch video:", url, error)
  }
}

// Track which URLs we've already prefetched
const prefetchedUrls = new Set<string>()

// Track pending prefetches to avoid duplicates
const pendingPrefetches = new Map<string, Promise<void>>()

/**
 * Hook to prefetch remote video assets
 * Call this from video/audio layers to prefetch their assets
 */
export const usePrefetchVideo = (
  asset: EditorStarterAsset,
  isActive: boolean,
): void => {
  const prefetchedRef = useRef(false)
  const src = asset.remoteUrl

  useEffect(() => {
    // Only prefetch remote URLs
    if (!src || prefetchedRef.current) {
      return
    }

    // Don't prefetch if not active yet (wait for premount)
    if (!isActive) {
      return
    }

    prefetchedRef.current = true

    // Check if already prefetching
    const existingPrefetch = pendingPrefetches.get(src)
    if (existingPrefetch) {
      return
    }

    // Start prefetch
    const prefetchPromise = prefetchVideo(src).finally(() => {
      pendingPrefetches.delete(src)
    })

    pendingPrefetches.set(src, prefetchPromise)
  }, [src, isActive])
}

/**
 * Clear the prefetch cache (useful for testing or memory management)
 */
export const clearPrefetchCache = (): void => {
  prefetchedUrls.clear()
  pendingPrefetches.clear()
}

