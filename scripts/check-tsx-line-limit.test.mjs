import assert from "node:assert/strict";
import test from "node:test";
import {
  checkTsxLineLimit,
  countPhysicalLines,
  isTrackedTsxPath,
} from "./check-tsx-line-limit.mjs";

function sourceWithLines(count, lineEnding = "\n", finalNewline = false) {
  return Buffer.from(
    Array.from({ length: count }, (_, index) => `line ${index + 1}`).join(lineEnding) +
      (finalNewline ? lineEnding : ""),
  );
}

test("accepts 199 and 200 physical lines, including blank content", () => {
  assert.equal(checkTsxLineLimit("Component.tsx", sourceWithLines(199)), null);
  assert.equal(checkTsxLineLimit("Component.tsx", sourceWithLines(200)), null);
  assert.deepEqual(checkTsxLineLimit("Component.tsx", sourceWithLines(201)), {
    path: "Component.tsx",
    lines: 201,
    maxLines: 200,
  });
  assert.equal(countPhysicalLines(Buffer.from("\n\n")), 2);
});

test("counts CRLF once and treats a final newline as a terminator", () => {
  assert.equal(countPhysicalLines(sourceWithLines(200, "\r\n")), 200);
  assert.equal(countPhysicalLines(sourceWithLines(200, "\r\n", true)), 200);
  assert.equal(countPhysicalLines(sourceWithLines(201, "\r\n", true)), 201);
});

test("counts an unterminated final line and standalone CR endings", () => {
  assert.equal(countPhysicalLines(Buffer.from("first\nlast")), 2);
  assert.equal(countPhysicalLines(Buffer.from("first\rlast\r")), 2);
  assert.equal(countPhysicalLines(Buffer.alloc(0)), 0);
});

test("only TSX paths are subject to this check", () => {
  assert.equal(isTrackedTsxPath("components/view.tsx"), true);
  assert.equal(isTrackedTsxPath("components/view.ts"), false);
  assert.equal(checkTsxLineLimit("example.ts", sourceWithLines(201)), null);
});
