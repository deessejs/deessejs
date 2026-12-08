"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Owns temporary object URLs and releases each one when the file changes. */
export function usePreviewObjectUrl() {
  const [url, setUrl] = useState<string | null>(null)
  const currentUrl = useRef<string | null>(null)

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  const clear = useCallback(() => {
    if (currentUrl.current) URL.revokeObjectURL(currentUrl.current)
    currentUrl.current = null
    setUrl(null)
  }, [])

  const setFile = useCallback((file: File) => {
    if (currentUrl.current) URL.revokeObjectURL(currentUrl.current)
    const objectUrl = URL.createObjectURL(file)
    currentUrl.current = objectUrl
    setUrl(objectUrl)
  }, [])

  return { url, setFile, clear }
}
