//VH MOBILE
var vh = window.innerHeight * 0.01;
document.documentElement.style.setProperty("--vh", `${vh}px`);

window.onbeforeunload = function (e) {
  return "Please click 'Stay on this Page' if you did this unintentionally";
};

// These names are used in the ids in index.html, for example "c-two-f-five"
const COLUMNS = ["one", "two", "three", "four", "five", "six"];
const UPPER_ROWS = ["one", "two", "three", "four", "five", "six"];
const BIG_ROWS = ["one", "two", "three", "four", "five"];

// The number in a field, or null if it is empty
function readField(id) {
  const value = document.getElementById(id).value;
  return value === "" ? null : Number(value);
}

function showScore(id, score) {
  const cell = document.getElementById(id);
  cell.replaceChildren();
  if (score === null) return;

  const text = document.createElement("p");
  text.textContent = score;
  cell.append(text);
}

// Work out every score from the fields, so a total can never be out of date
function updateScores() {
  const scores = [];

  for (const column of COLUMNS) {
    const upper = upperScore(UPPER_ROWS.map((row) => readField(`c-${column}-f-${row}`)));
    const maxMin = maxMinScore(
      readField(`max-c-${column}-f-one`),
      readField(`min-c-${column}-f-one`),
      readField(`c-${column}-f-one`)
    );
    const big = sumScore(BIG_ROWS.map((row) => readField(`big-c-${column}-f-${row}`)));

    showScore(`c-${column}-score`, upper);
    showScore(`maxMin-c-${column}-score`, maxMin);
    showScore(`big-c-${column}-score`, big);
    scores.push(upper, maxMin, big);
  }

  showScore("final-score", sumScore(scores));
}

document.addEventListener("input", updateScores);
// Browsers can put old numbers back into the fields when a page is reopened
window.addEventListener("pageshow", updateScores);
