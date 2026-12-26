// Tests the scoring rules on their own. Run with: npm run test:scoring
const test = require("node:test");
const assert = require("node:assert/strict");
const { upperScore, maxMinScore, sumScore } = require("../js/scoring.js");

test("rows 1 to 6 are added up", () => {
  assert.equal(upperScore([3, 6, 9, 12, 15, 6]), 51);
});

test("the 30 point bonus starts at exactly 60", () => {
  assert.equal(upperScore([3, 6, 9, 12, 15, 14]), 59);
  assert.equal(upperScore([3, 6, 9, 12, 15, 15]), 90);
  assert.equal(upperScore([3, 6, 9, 12, 15, 18]), 93);
});

test("empty rows are skipped", () => {
  assert.equal(upperScore([null, 6, null, null, null, 18]), 24);
});

test("MAX minus MIN is multiplied by the 1 row", () => {
  assert.equal(maxMinScore(25, 10, 3), 45);
  assert.equal(maxMinScore(10, 15, 2), -10);
});

test("MAX/MIN has no score until both are filled in", () => {
  assert.equal(maxMinScore(20, null, 3), null);
  assert.equal(maxMinScore(null, 8, 3), null);
});

test("an empty 1 row makes MAX/MIN worth 0", () => {
  assert.equal(maxMinScore(25, 10, null), 0);
});

test("the big scores are added up without a bonus", () => {
  assert.equal(sumScore([45, 38, 58, 64, 80]), 285);
});

test("an empty block has no score, but a 0 counts as filled in", () => {
  assert.equal(upperScore([null, null, null, null, null, null]), null);
  assert.equal(sumScore([null, null, null, null, null]), null);
  assert.equal(upperScore([0, null, null, null, null, null]), 0);
  assert.equal(sumScore([0, null, null, null, null]), 0);
});
