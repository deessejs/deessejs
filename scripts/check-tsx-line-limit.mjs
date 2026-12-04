import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
} from "node:fs";

export const MAX_TSX_LINES = 200;

export function isTrackedTsxPath(path) {
  return path.endsWith(".tsx");
}

export function countPhysicalLines(contents) {
  if (contents.length === 0) return 0;

  let lines = 1;
  for (let index = 0; index < contents.length; index += 1) {
    const character = contents[index];
    if (character === 10) {
      lines += 1;
    } else if (character === 13) {
      lines += 1;
      if (contents[index + 1] === 10) index += 1;
    }
  }

  const lastCharacter = contents[contents.length - 1];
  return lastCharacter === 10 || lastCharacter === 13 ? lines - 1 : lines;
}

export function checkTsxLineLimit(path, contents, maxLines = MAX_TSX_LINES) {
  if (!isTrackedTsxPath(path)) return null;
  const lines = countPhysicalLines(contents);
  return lines > maxLines ? { path, lines, maxLines } : null;
}

export function readTrackedTsxFile(path) {
  const pathStats = lstatSync(path);
  if (pathStats.isSymbolicLink()) {
    throw new Error("tracked TSX symbolic links are not allowed");
  }
  if (!pathStats.isFile()) {
    throw new Error("tracked TSX path is not a regular file");
  }

  const noFollow = constants.O_NOFOLLOW ?? 0;
  const descriptor = openSync(path, constants.O_RDONLY | noFollow);
  try {
    const descriptorStats = fstatSync(descriptor);
    if (
      !descriptorStats.isFile() ||
      descriptorStats.dev !== pathStats.dev ||
      descriptorStats.ino !== pathStats.ino
    ) {
      throw new Error("tracked TSX path changed while it was being checked");
    }
    return readFileSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

function main() {
  const entries = execFileSync("git", ["ls-files", "--stage", "-z", "--cached"], {
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);
  const paths = [];
  let failed = false;
  for (const entry of entries) {
    const separator = entry.indexOf("\t");
    const mode = entry.slice(0, separator).split(" ", 1)[0];
    const path = entry.slice(separator + 1);
    if (!isTrackedTsxPath(path)) continue;
    if (mode !== "100644" && mode !== "100755") {
      process.stderr.write(
        `${path}: tracked TSX path has non-regular Git mode ${mode}\n`,
      );
      failed = true;
      continue;
    }
    paths.push(path);
  }

  const violations = paths.flatMap((path) => {
    try {
      const violation = checkTsxLineLimit(path, readTrackedTsxFile(path));
      return violation ? [violation] : [];
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        process.stderr.write(`${path}: tracked TSX file is missing from the working tree\n`);
      } else {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write(`${path}: ${message}\n`);
      }
      failed = true;
      return [];
    }
  });

  if (violations.length > 0) {
    for (const { path, lines, maxLines } of violations) {
      process.stderr.write(`${path}: ${lines} physical lines (maximum ${maxLines})\n`);
    }
    failed = true;
  }

  if (failed) {
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`Checked ${paths.length} tracked TSX files; maximum ${MAX_TSX_LINES} physical lines.\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main();
}
