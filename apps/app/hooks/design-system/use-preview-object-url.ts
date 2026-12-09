"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Owns temporary object URLs and releases each one when the file changes. */
export function usePreviewObjectUrl() {
  const [url, setUrl] = useState<string | null>(null)
  const cleanup = useRef<(() => void) | null>(null)

  const release = useCallback(() => {
    cleanup.current?.()
    cleanup.current = null
  }, [])

  useEffect(() => release, [release])

  const clear = useCallback(() => {
    release()
    setUrl(null)
  }, [release])

  const setFile = useCallback(
    (file: File) => {
      release()
      const objectUrl = URL.createObjectURL(file)
      cleanup.current = () => URL.revokeObjectURL(objectUrl)
      setUrl(objectUrl)
    },
    [release]
  )

  return { url, setFile, clear }
}
