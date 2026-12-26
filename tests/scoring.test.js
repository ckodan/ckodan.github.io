// Tests the scoring rules on their own. Run with: npm run test:scoring
const test = require("node:test");
const assert = require("node:assert/strict");
const { isPossibleScore, isMaxBelowMin, upperScore, maxMinScore, sumScore } = require("../js/scoring.js");

// Every score from -100 to 200 that a row accepts
function acceptedScores(row) {
  return Array.from({ length: 301 }, (_, index) => index - 100).filter((score) => isPossibleScore(row, score));
}

test("rows 1 to 6 accept only their own number, up to five times", () => {
  assert.deepEqual(acceptedScores("one"), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(acceptedScores("two"), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(acceptedScores("three"), [0, 3, 6, 9, 12, 15]);
  assert.deepEqual(acceptedScores("four"), [0, 4, 8, 12, 16, 20]);
  assert.deepEqual(acceptedScores("five"), [0, 5, 10, 15, 20, 25]);
  assert.deepEqual(acceptedScores("six"), [0, 6, 12, 18, 24, 30]);
});

test("MAX and MIN accept everything from 5 to 30, but not 0", () => {
  const from5To30 = Array.from({ length: 26 }, (_, index) => 5 + index);
  assert.deepEqual(acceptedScores("max-one"), from5To30);
  assert.deepEqual(acceptedScores("min-one"), from5To30);
});

test("MAX 30, MIN 5 and five 1s make 125", () => {
  assert.equal(maxMinScore(30, 5, 5), 125);
});

test("KENTA to YAMB accept only scores the dice can give", () => {
  assert.deepEqual(acceptedScores("big-one"), [0, 46, 56, 66]);
  assert.deepEqual(acceptedScores("big-two"), [0, 23, 26, 29, 32, 35, 38]);
  // 36 and 59 can't be made from three the same and two the same
  assert.deepEqual(acceptedScores("big-three"), [
    0, 35, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 60,
  ]);
  assert.deepEqual(acceptedScores("big-four"), [0, 44, 48, 52, 56, 60, 64]);
  assert.deepEqual(acceptedScores("big-five"), [0, 55, 60, 65, 70, 75, 80]);
});

test("a score with decimals is impossible", () => {
  assert.equal(isPossibleScore("max-one", 7.5), false);
});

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
});

test("MAX lower than MIN is wrong and has no score", () => {
  assert.equal(isMaxBelowMin(10, 15), true);
  assert.equal(maxMinScore(10, 15, 2), null);
});

test("the same MAX and MIN is fine and worth 0", () => {
  assert.equal(isMaxBelowMin(15, 15), false);
  assert.equal(maxMinScore(15, 15, 2), 0);
});

test("MAX and MIN aren't compared until both are filled in", () => {
  assert.equal(isMaxBelowMin(10, null), false);
  assert.equal(isMaxBelowMin(null, 10), false);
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
