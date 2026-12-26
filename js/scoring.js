// The scoring rules. Nothing here touches the page, so the rules can be tested on their own.
// An empty field is null. A score is null while there is nothing to show yet.

const BONUS_FROM = 60;
const BONUS = 30;

const DICE = [1, 2, 3, 4, 5, 6];
const FIVE_DICE_SUMS = Array.from({ length: 26 }, (_, index) => 5 + index); // 5 to 30

// The scores each row can have. 0 is for a row that is crossed out.
// The names match the ids in index.html: "big-c-two-f-one" is in row "big-one".
const POSSIBLE_SCORES = {
  "one": timesUpToFive(1),
  "two": timesUpToFive(2),
  "three": timesUpToFive(3),
  "four": timesUpToFive(4),
  "five": timesUpToFive(5),
  "six": timesUpToFive(6),
  // MAX and MIN: the five dice added up. They can't be crossed out, so no 0.
  "max-one": FIVE_DICE_SUMS,
  "min-one": FIVE_DICE_SUMS,
  // KENTA: thrown in the first, second or third throw
  "big-one": [0, 66, 56, 46],
  // TRILING: three the same, plus 20
  "big-two": [0, ...DICE.map((die) => 3 * die + 20)],
  // FUL: three the same and two the same, plus 30. Five the same count too.
  "big-three": [0, ...DICE.flatMap((three) => DICE.map((two) => 3 * three + 2 * two + 30))],
  // KARE: four the same, plus 40
  "big-four": [0, ...DICE.map((die) => 4 * die + 40)],
  // YAMB: five the same, plus 50
  "big-five": [0, ...DICE.map((die) => 5 * die + 50)],
};

function timesUpToFive(die) {
  return [0, 1, 2, 3, 4, 5].map((count) => count * die);
}

function isPossibleScore(row, score) {
  return POSSIBLE_SCORES[row].includes(score);
}

function sum(values) {
  return values.reduce((total, value) => total + (value ?? 0), 0);
}

function isBlank(values) {
  return values.every((value) => value === null);
}

// Rows 1 to 6: add them up, plus a bonus from 60 points
function upperScore(values) {
  if (isBlank(values)) return null;
  const points = sum(values);
  return points >= BONUS_FROM ? points + BONUS : points;
}

// MAX lower than MIN is a mistake. The same number in both is fine.
function isMaxBelowMin(max, min) {
  return max !== null && min !== null && max < min;
}

// (MAX - MIN) x the "1" row. An empty MIN is not a 0, so wait for both.
function maxMinScore(max, min, ones) {
  if (max === null || min === null || isMaxBelowMin(max, min)) return null;
  return (max - min) * (ones ?? 0);
}

// KENTA to YAMB, and the grand total: add up whatever is filled in
function sumScore(values) {
  return isBlank(values) ? null : sum(values);
}

// Lets the tests load this file in Node.js. Browsers skip it.
if (typeof module !== "undefined") {
  module.exports = { isPossibleScore, isMaxBelowMin, upperScore, maxMinScore, sumScore };
}
