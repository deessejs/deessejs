import { lstat, readFile, readdir } from "node:fs/promises"
import { join } from "node:path"

export async function readMarkdownDirectory(root, directory) {
  let physicalDirectory = root
  const segments = directory.split("/")
  for (const [index, segment] of segments.entries()) {
    physicalDirectory = join(physicalDirectory, segment)
    let stats
    try {
      stats = await lstat(physicalDirectory)
    } catch (error) {
      if (error.code === "ENOENT") return []
      throw error
    }
    if (stats.isSymbolicLink()) {
      throw new Error(`${directory} must not contain symlinked path segments.`)
    }
    if (index < segments.length - 1 && !stats.isDirectory()) {
      throw new Error(`${directory} must have regular directory path segments.`)
    }
  }

  const directoryStats = await lstat(physicalDirectory)
  if (!directoryStats.isDirectory()) {
    throw new Error(`${directory} must be a regular directory.`)
  }

  const names = await readdir(physicalDirectory)
  return Promise.all(
    names.filter((name) => name.endsWith(".mdx")).map(async (name) => {
      const path = `${directory}/${name}`
      const physicalPath = join(physicalDirectory, name)
      const stats = await lstat(physicalPath)
      if (!stats.isFile()) {
        throw new Error(`${path} must be a regular file, not a symlink or directory.`)
      }
      return { path, content: await readFile(physicalPath, "utf8") }
    })
  )
}
