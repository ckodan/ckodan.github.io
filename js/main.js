// These names are used in the ids in index.html, for example "c-two-f-five"
const COLUMNS = ["one", "two", "three", "four", "five", "six"];
const UPPER_ROWS = ["one", "two", "three", "four", "five", "six"];
const BIG_ROWS = ["one", "two", "three", "four", "five"];

// The name the game is saved under in the browser
const SAVED_GAME = "jamb-game";
const fields = document.querySelectorAll("input");

// "c-two-f-five" is in row "five", "big-c-two-f-one" in row "big-one"
function rowOf(field) {
  return field.id.replace(/c-[a-z]+-f-/, "");
}

function hasImpossibleScore(field) {
  // badInput: something that isn't a number, such as "-"
  if (field.validity.badInput) return true;
  return field.value !== "" && !isPossibleScore(rowOf(field), Number(field.value));
}

// The score in a field, or null if it is empty or impossible
function readField(id) {
  const field = document.getElementById(id);
  return field.value === "" || hasImpossibleScore(field) ? null : Number(field.value);
}

// MAX and MIN of a column are checked together, every other field on its own
function checkedTogether(field) {
  const id = field.id.replace(/^(max|min)-/, "");
  if (id === field.id) return [field];
  return [document.getElementById(`max-${id}`), document.getElementById(`min-${id}`)];
}

function isWrong(field) {
  if (hasImpossibleScore(field)) return true;
  const [max, min] = checkedTogether(field);
  return min !== undefined && isMaxBelowMin(readField(max.id), readField(min.id));
}

// Shows a wrong score in red (see main.css)
function markField(field) {
  if (isWrong(field)) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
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

function saveGame() {
  const game = {};
  for (const field of fields) game[field.id] = field.value;
  try {
    localStorage.setItem(SAVED_GAME, JSON.stringify(game));
  } catch {
    // The browser doesn't allow saving. The sheet still works without it.
  }
}

// The saved game, or null if there is none or it can't be read
function loadGame() {
  try {
    const game = JSON.parse(localStorage.getItem(SAVED_GAME));
    return typeof game === "object" ? game : null;
  } catch {
    return null;
  }
}

function showSavedGame() {
  const game = loadGame();
  if (game !== null) {
    for (const field of fields) field.value = game[field.id] ?? "";
  }
  fields.forEach(markField);
  updateScores();
}

function startNewGame() {
  const isEmpty = [...fields].every((field) => field.value === "");
  if (!isEmpty && !confirm("Start a new game? This clears the whole sheet.")) return;

  for (const field of fields) field.value = "";
  fields.forEach(markField);
  saveGame();
  updateScores();
}

document.addEventListener("input", (event) => {
  // Not red while typing, because "1" can be the start of "12"
  for (const field of checkedTogether(event.target)) {
    if (field === event.target || !hasImpossibleScore(field)) field.removeAttribute("aria-invalid");
  }
  saveGame();
  updateScores();
});
for (const field of fields) field.addEventListener("blur", () => checkedTogether(field).forEach(markField));
document.getElementById("new-game").addEventListener("click", startNewGame);

// Show the game right away, so typing early can't replace it with an empty sheet
showSavedGame();
// Browsers can put old numbers back into the fields when a page is reopened
window.addEventListener("pageshow", showSavedGame);
// The game was changed in another tab
window.addEventListener("storage", showSavedGame);
