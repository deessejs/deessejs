import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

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

function main() {
  const paths = execFileSync("git", ["ls-files", "-z", "--cached"], {
    encoding: "utf8",
  })
    .split("\0")
    .filter(isTrackedTsxPath);
  const violations = paths.flatMap((path) => {
    try {
      const violation = checkTsxLineLimit(path, readFileSync(path));
      return violation ? [violation] : [];
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        process.stderr.write(`${path}: tracked TSX file is missing from the working tree\n`);
        process.exitCode = 1;
        return [];
      }
      throw error;
    }
  });

  if (violations.length > 0) {
    for (const { path, lines, maxLines } of violations) {
      process.stderr.write(`${path}: ${lines} physical lines (maximum ${maxLines})\n`);
    }
    process.exitCode = 1;
    return;
  }

  process.stdout.write(`Checked ${paths.length} tracked TSX files; maximum ${MAX_TSX_LINES} physical lines.\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main();
}
