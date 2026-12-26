// The scoring rules. Nothing here touches the page, so the rules can be tested on their own.
// An empty field is null. A score is null while there is nothing to show yet.

const BONUS_FROM = 60;
const BONUS = 30;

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

// (MAX - MIN) x the "1" row. An empty MIN is not a 0, so wait for both.
function maxMinScore(max, min, ones) {
  if (max === null || min === null) return null;
  return (max - min) * (ones ?? 0);
}

// KENTA to YAMB, and the grand total: add up whatever is filled in
function sumScore(values) {
  return isBlank(values) ? null : sum(values);
}

// Lets the tests load this file in Node.js. Browsers skip it.
if (typeof module !== "undefined") {
  module.exports = { upperScore, maxMinScore, sumScore };
}
