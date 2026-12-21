export const parseFields = (text) => {
  const opening = text.indexOf("---")
  const closing = opening === 0 ? text.indexOf("\n---", 3) : -1
  const block = closing === -1 ? "" : text.slice(3, closing).trim()
  const field = (key) => {
    const match = block.match(
      new RegExp(`^${key}:\\s*(?:"([^"]*)"|'([^']*)'|([^\\n#]+))`, "m")
    )
    return (match?.[1] ?? match?.[2] ?? match?.[3])?.trim()
  }
  return { field, block }
}
