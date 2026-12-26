// Tests the real page in Chrome. Run with: npm run test:page
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test, expect } = require("@playwright/test");

const PAGE = pathToFileURL(path.join(__dirname, "..", "index.html")).href;

let errors;
let outsideRequests;

async function openSheet(page) {
  page.on("pageerror", (error) => errors.push(error.message));
  // The page should work without the internet
  await page.route(/^https?:/, (route) => {
    outsideRequests.push(route.request().url());
    return route.abort();
  });
  await page.goto(PAGE);
}

// A new tab, because on a reload the browser can put numbers back by itself
async function reopenSheet(page) {
  const tab = await page.context().newPage();
  await openSheet(tab);
  return tab;
}

test.beforeEach(async ({ page }) => {
  errors = [];
  outsideRequests = [];
  await openSheet(page);
});

test.afterEach(() => {
  expect(errors).toEqual([]);
  expect(outsideRequests).toEqual([]);
});

test("an empty sheet shows no scores", async ({ page }) => {
  await expect(page.locator("#final-score")).toHaveText("");
  await expect(page.locator("#c-one-score")).toHaveText("");
});

test("totals update while typing, without clicking", async ({ page }) => {
  await page.locator("#c-one-f-six").pressSequentially("24");
  await expect(page.locator("#c-one-score")).toHaveText("24");
  await expect(page.locator("#final-score")).toHaveText("24");
});

test("changing or clearing a number corrects the totals", async ({ page }) => {
  await page.fill("#big-c-one-f-five", "80");
  await page.fill("#big-c-two-f-five", "70");
  await expect(page.locator("#final-score")).toHaveText("150");

  await page.fill("#big-c-one-f-five", "0");
  await expect(page.locator("#final-score")).toHaveText("70");

  await page.fill("#big-c-two-f-five", "");
  await expect(page.locator("#big-c-two-score")).toHaveText("");
  await expect(page.locator("#final-score")).toHaveText("0");
});

test("MAX/MIN stays blank until both are filled in", async ({ page }) => {
  await page.fill("#c-one-f-one", "3");
  await page.fill("#max-c-one-f-one", "25");
  await expect(page.locator("#maxMin-c-one-score")).toHaveText("");
  await expect(page.locator("#final-score")).toHaveText("3");

  await page.fill("#min-c-one-f-one", "10");
  await expect(page.locator("#maxMin-c-one-score")).toHaveText("45");
  await expect(page.locator("#final-score")).toHaveText("48");
});

test("a full sheet adds up in every column", async ({ page }) => {
  const names = ["one", "two", "three", "four", "five", "six"];
  let filled = 0;
  const fill = async (id, value) => {
    await page.fill(`#${id}`, String(value));
    filled += 1;
  };

  for (const [index, column] of names.entries()) {
    // Different numbers in each column, so mixed-up columns are noticed
    const n = index + 1;
    for (const [rowIndex, row] of names.entries()) await fill(`c-${column}-f-${row}`, index * (rowIndex + 1));
    await fill(`max-c-${column}-f-one`, 20 + index);
    await fill(`min-c-${column}-f-one`, 10);
    await fill(`big-c-${column}-f-one`, 66);
    await fill(`big-c-${column}-f-two`, 3 * n + 20);
    await fill(`big-c-${column}-f-three`, 5 * n + 30);
    await fill(`big-c-${column}-f-four`, 4 * n + 40);
    await fill(`big-c-${column}-f-five`, 5 * n + 50);
  }
  expect(await page.locator("input").count()).toBe(filled);

  for (const [index, column] of names.entries()) {
    await expect(page.locator(`#c-${column}-score`)).toHaveText(["0", "21", "42", "93", "114", "135"][index]);
    await expect(page.locator(`#maxMin-c-${column}-score`)).toHaveText(["0", "11", "24", "39", "56", "75"][index]);
    await expect(page.locator(`#big-c-${column}-score`)).toHaveText(["223", "240", "257", "274", "291", "308"][index]);
  }
  await expect(page.locator("[aria-invalid]")).toHaveCount(0);
  // 405 from the rows, 205 from MAX/MIN, 1593 from the big scores
  await expect(page.locator("#final-score")).toHaveText("2203");
});

test("an impossible score turns red and isn't counted", async ({ page }) => {
  await page.fill("#c-one-f-six", "24");
  for (const [id, score] of [
    ["c-one-f-four", "7"],
    ["c-one-f-one", "-5"],
    ["max-c-one-f-one", "31"],
    ["min-c-one-f-one", "0"],
    ["big-c-six-f-one", "50"],
    ["big-c-six-f-five", "999"],
  ]) {
    const field = page.locator(`#${id}`);
    const normal = await field.evaluate((input) => getComputedStyle(input).backgroundColor);
    await field.fill(score);
    await field.blur();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).not.toHaveCSS("background-color", normal);
    await expect(field).toHaveValue(score);
    await expect(page.locator("#final-score")).toHaveText("24");
  }
  await expect(page.locator("#c-one-f-six")).not.toHaveAttribute("aria-invalid");
});

test("a half typed score isn't red and isn't counted yet", async ({ page }) => {
  const field = page.locator("#c-one-f-six");
  await field.pressSequentially("1");
  await expect(field).not.toHaveAttribute("aria-invalid");
  await expect(page.locator("#final-score")).toHaveText("");

  await field.pressSequentially("2");
  await field.blur();
  await expect(field).not.toHaveAttribute("aria-invalid");
  await expect(page.locator("#final-score")).toHaveText("12");
});

test("correcting an impossible score makes it count", async ({ page }) => {
  const field = page.locator("#big-c-one-f-one");
  await field.fill("67");
  await field.blur();
  await expect(field).toHaveAttribute("aria-invalid", "true");

  await field.fill("66");
  await field.blur();
  await expect(field).not.toHaveAttribute("aria-invalid");
  await expect(page.locator("#final-score")).toHaveText("66");
});

test("something that isn't a number turns red", async ({ page }) => {
  const field = page.locator("#c-one-f-six");
  await field.pressSequentially("-");
  await field.blur();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#final-score")).toHaveText("");
});

test("every field except MAX and MIN can be crossed out with a 0", async ({ page }) => {
  for (const field of await page.locator("input").all()) await field.fill("0");
  await page.locator("#new-game").focus();
  const red = await page.locator("[aria-invalid]").evaluateAll((inputs) => inputs.map((input) => input.id));
  expect(red).toHaveLength(12);
  for (const id of red) expect(id).toMatch(/^(max|min)-/);
  await expect(page.locator("#final-score")).toHaveText("0");
});

test("an old saved game with an impossible score still opens", async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem("jamb-game", JSON.stringify({ "c-one-f-six": "24", "c-one-f-five": "999" }))
  );
  const reopened = await reopenSheet(page);
  await expect(reopened.locator("#c-one-f-five")).toHaveValue("999");
  await expect(reopened.locator("#c-one-f-five")).toHaveAttribute("aria-invalid", "true");
  await expect(reopened.locator("#final-score")).toHaveText("24");

  reopened.once("dialog", (dialog) => dialog.accept());
  await reopened.getByRole("button", { name: "New game" }).click();
  await expect(reopened.locator("[aria-invalid]")).toHaveCount(0);
});

// Phones upright and sideways, and a large screen
const SCREENS = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1920, height: 1080 },
];

for (const screen of SCREENS) {
  test(`labels and scores fit at ${screen.width}x${screen.height}`, async ({ page }) => {
    await page.setViewportSize(screen);
    for (const column of ["one", "two", "three", "four", "five", "six"]) {
      await page.fill(`#big-c-${column}-f-one`, "66");
      await page.fill(`#big-c-${column}-f-four`, "64");
      await page.fill(`#big-c-${column}-f-five`, "80");
    }
    await expect(page.locator("#final-score")).toHaveText("1260");

    // Compare the text itself with its cell, because the <p> can be wider than the text
    const texts = await page.locator("p").evaluateAll((labels) =>
      labels
        .filter((label) => label.textContent.trim() !== "")
        .map((label) => {
          const range = document.createRange();
          range.selectNodeContents(label);
          const text = range.getBoundingClientRect();
          const cell = label.parentElement.getBoundingClientRect();
          return {
            name: label.textContent.trim(),
            spaceLeft: text.left - cell.left,
            spaceRight: cell.right - text.right,
            offCentre: Math.abs((text.top + text.bottom) / 2 - (cell.top + cell.bottom) / 2),
            fontSize: parseFloat(getComputedStyle(label).fontSize),
          };
        })
    );

    expect(texts.length).toBeGreaterThan(20);
    for (const { name, spaceLeft, spaceRight, offCentre, fontSize } of texts) {
      expect.soft(spaceLeft, `${name}: space on the left`).toBeGreaterThanOrEqual(0);
      expect.soft(spaceRight, `${name}: space on the right`).toBeGreaterThanOrEqual(0);
      expect.soft(offCentre, `${name}: distance from the middle`).toBeLessThanOrEqual(2);
      expect.soft(fontSize, `${name}: text size`).toBeGreaterThanOrEqual(10);
    }
  });
}

test("the page wrapper is as tall as the sheet", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const wrap = await page.locator("#wrap").boundingBox();
  const total = await page.locator("#container-final-score").boundingBox();
  expect(wrap.y + wrap.height).toBeGreaterThanOrEqual(total.y + total.height);
});

test("the game is still there when the page is opened again", async ({ page }) => {
  await page.fill("#c-one-f-six", "24");
  await page.fill("#big-c-six-f-five", "0");
  await page.fill("#big-c-two-f-one", "66");
  await page.fill("#big-c-two-f-one", "");

  const reopened = await reopenSheet(page);
  await expect(reopened.locator("#c-one-f-six")).toHaveValue("24");
  await expect(reopened.locator("#big-c-six-f-five")).toHaveValue("0");
  await expect(reopened.locator("#big-c-two-f-one")).toHaveValue("");
  await expect(reopened.locator("#c-one-score")).toHaveText("24");
  await expect(reopened.locator("#final-score")).toHaveText("24");
});

test("a reload keeps the game and doesn't ask anything", async ({ page }) => {
  let questions = 0;
  page.on("dialog", (dialog) => {
    questions += 1;
    return dialog.accept();
  });
  await page.locator("#c-one-f-six").pressSequentially("24");
  await page.reload();
  await expect(page.locator("#c-one-f-six")).toHaveValue("24");
  await expect(page.locator("#final-score")).toHaveText("24");
  expect(questions).toBe(0);
});

test("two open tabs show the same game", async ({ page }) => {
  const second = await reopenSheet(page);
  await page.fill("#c-one-f-six", "24");
  await expect(second.locator("#c-one-f-six")).toHaveValue("24");

  await second.fill("#c-two-f-six", "18");
  await expect(page.locator("#final-score")).toHaveText("42");
});

test("New game clears the sheet and the saved game", async ({ page }) => {
  await page.fill("#c-one-f-six", "24");
  await page.fill("#big-c-six-f-five", "80");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "New game" }).click();

  for (const sheet of [page, await reopenSheet(page)]) {
    await expect(sheet.locator("#c-one-f-six")).toHaveValue("");
    await expect(sheet.locator("#big-c-six-f-five")).toHaveValue("");
    await expect(sheet.locator("#c-one-score")).toHaveText("");
    await expect(sheet.locator("#final-score")).toHaveText("");
  }
});

test("saying no to New game keeps everything", async ({ page }) => {
  await page.fill("#c-one-f-six", "24");

  let questions = 0;
  page.on("dialog", (dialog) => {
    questions += 1;
    return dialog.dismiss();
  });
  await page.getByRole("button", { name: "New game" }).click();
  expect(questions).toBe(1);

  for (const sheet of [page, await reopenSheet(page)]) {
    await expect(sheet.locator("#c-one-f-six")).toHaveValue("24");
    await expect(sheet.locator("#final-score")).toHaveText("24");
  }
});

test("New game doesn't ask when the sheet is empty", async ({ page }) => {
  let questions = 0;
  page.on("dialog", (dialog) => {
    questions += 1;
    return dialog.accept();
  });
  await page.getByRole("button", { name: "New game" }).click();
  expect(questions).toBe(0);
});

test("the sheet works when the browser blocks saving", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.goto(PAGE);
  await page.fill("#c-one-f-six", "24");
  await expect(page.locator("#final-score")).toHaveText("24");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "New game" }).click();
  await expect(page.locator("#c-one-f-six")).toHaveValue("");
  await expect(page.locator("#final-score")).toHaveText("");
});

for (const damaged of ["not a game", "null", "5", '{"c-one-f-six":"abc"}']) {
  test(`the sheet works when the saved game is damaged: ${damaged}`, async ({ page }) => {
    await page.evaluate((text) => localStorage.setItem("jamb-game", text), damaged);
    const reopened = await reopenSheet(page);
    await expect(reopened.locator("#final-score")).toHaveText("");

    await reopened.fill("#c-one-f-six", "24");
    await expect(reopened.locator("#final-score")).toHaveText("24");
    const again = await reopenSheet(reopened);
    await expect(again.locator("#final-score")).toHaveText("24");
  });
}

test("the New game button is below the sheet and easy to tap on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const button = await page.getByRole("button", { name: "New game" }).boundingBox();
  const total = await page.locator("#container-final-score").boundingBox();
  expect(button.y).toBeGreaterThanOrEqual(total.y + total.height + 8);
  expect(button.height).toBeGreaterThanOrEqual(44);
  expect(button.x).toBeGreaterThanOrEqual(0);
  expect(button.x + button.width).toBeLessThanOrEqual(390);
});

test("every field is named after its row and column", async ({ page }) => {
  const columns = ["down", "up and down", "up", "N", "R", "O"];
  // The row's name is the text you see at the start of the row
  const fields = await page.locator("input").evaluateAll((inputs) =>
    inputs.map((input) => {
      const cell = input.parentElement;
      const cells = [...cell.parentElement.children];
      return { id: input.id, row: cells[0].textContent.trim(), column: cells.indexOf(cell) - 1 };
    })
  );
  expect(fields).toHaveLength(78);
  for (const { id, row, column } of fields) {
    await expect(page.locator(`#${id}`)).toHaveAccessibleName(`${row}, column ${columns[column]}`);
  }
});

test("the arrows above the columns show and have names", async ({ page }) => {
  // \uFE0E asks for a plain arrow instead of an emoji
  for (const [name, arrow] of [["Down", "↓"], ["Up and down", "↕\uFE0E"], ["Up", "↑"]]) {
    await expect(page.getByRole("img", { name, exact: true })).toHaveText(arrow);
  }
});

test("Tab goes across each row, then to New game", async ({ page }) => {
  // The order you see on the screen: top to bottom, left to right
  const expected = await page.locator("input").evaluateAll((inputs) =>
    inputs
      .map((input) => ({ id: input.id, box: input.getBoundingClientRect() }))
      .sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)
      .map(({ id }) => id)
  );
  const visited = [];
  for (let i = 0; i <= expected.length; i += 1) {
    await page.keyboard.press("Tab");
    visited.push(await page.evaluate(() => document.activeElement.id));
  }
  expect(visited).toEqual([...expected, "new-game"]);
});

test("the field you're in has a clear outline, also when it's red", async ({ page }) => {
  const field = page.locator("#c-two-f-four");
  await expect(field).toHaveCSS("outline-style", "none");
  await field.fill("7");
  await field.blur();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await field.focus();
  await expect(field).toHaveCSS("outline-style", "solid");
  await expect(field).toHaveCSS("outline-width", "3px");
  await expect(field).toHaveCSS("outline-color", "rgb(0, 0, 255)");
  // Inside the field, where the next cell can't cover it
  await expect(field).toHaveCSS("outline-offset", "-3px");
});

test("MAX lower than MIN turns both red and isn't counted", async ({ page }) => {
  const max = page.locator("#max-c-two-f-one");
  const min = page.locator("#min-c-two-f-one");
  await page.fill("#c-two-f-one", "3");
  await max.fill("10");
  await min.fill("15");
  // Not red while still typing
  await expect(page.locator("[aria-invalid]")).toHaveCount(0);
  await min.blur();
  await expect(max).toHaveAttribute("aria-invalid", "true");
  await expect(min).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("[aria-invalid]")).toHaveCount(2);
  await expect(page.locator("#maxMin-c-two-score")).toHaveText("");
  await expect(page.locator("#final-score")).toHaveText("3");

  // A saved game shows it too
  const reopened = await reopenSheet(page);
  await expect(reopened.locator("[aria-invalid]")).toHaveCount(2);

  // Correcting one of them clears both
  await max.fill("25");
  await expect(page.locator("[aria-invalid]")).toHaveCount(0);
  await max.blur();
  await expect(page.locator("[aria-invalid]")).toHaveCount(0);
  await expect(page.locator("#maxMin-c-two-score")).toHaveText("30");
  await expect(page.locator("#final-score")).toHaveText("33");
});

test("an impossible MAX stays red while MIN is typed", async ({ page }) => {
  await page.fill("#max-c-two-f-one", "31");
  await page.fill("#min-c-two-f-one", "10");
  await expect(page.locator("#max-c-two-f-one")).toHaveAttribute("aria-invalid", "true");
  await page.locator("#min-c-two-f-one").blur();
  await expect(page.locator("#max-c-two-f-one")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#min-c-two-f-one")).not.toHaveAttribute("aria-invalid");
});

test("fields have no arrows in Firefox and use the page's font", async ({ page }) => {
  const pageFont = await page.locator("body").evaluate((body) => getComputedStyle(body).fontFamily);
  const fields = await page.locator("input").evaluateAll((inputs) =>
    inputs.map((input) => {
      const style = getComputedStyle(input);
      return { id: input.id, appearance: style.appearance, font: style.fontFamily };
    })
  );
  expect(fields.length).toBe(78);
  for (const field of fields) {
    expect(field).toEqual({ id: field.id, appearance: "textfield", font: pageFont });
  }
});

test("the headings stay visible above their columns while scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  const headings = page.locator("#headings");
  const before = await headings.boundingBox();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);

  const after = await headings.boundingBox();
  expect(after).toEqual({ ...before, y: 0 });
  // The rows scroll behind them, not over them or through them
  await expect(headings).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const onTop = await page.evaluate(() => Boolean(document.elementFromPoint(195, 25).closest("#headings")));
  expect(onTop).toBe(true);

  // Each heading is above its own column
  const left = (cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().left));
  const headingCells = await page.locator("#headings > div").evaluateAll(left);
  const lastRow = await page.locator("#container-big-scores .score > div").evaluateAll(left);
  expect(headingCells).toHaveLength(7);
  expect(headingCells).toEqual(lastRow);
});

test("the field you move to is never behind the headings", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.locator("input").last().focus();
  const count = await page.locator("input").count();
  for (let i = 1; i < count; i++) {
    await page.keyboard.press("Shift+Tab");
    const gap = await page.evaluate(() => {
      const headings = document.getElementById("headings").getBoundingClientRect();
      return document.activeElement.getBoundingClientRect().top - headings.bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
  }
  await expect(page.locator("#c-one-f-one")).toBeFocused();
});

test("the browser tab has an icon that opens", async ({ page }) => {
  const width = await page.locator('link[rel="icon"]').evaluate(async (link) => {
    const icon = new Image();
    icon.src = link.href;
    await icon.decode();
    return icon.width;
  });
  expect(width).toBeGreaterThan(0);
});

test("the sheet fills a phone and stops at 900 pixels in the middle of a wide screen", async ({ page }) => {
  for (const [screen, x, width] of [[390, 0, 390], [900, 0, 900], [1920, 510, 900]]) {
    await page.setViewportSize({ width: screen, height: 800 });
    for (const part of ["#headings", "#container-columns", "#container-max-min", "#container-big-scores"]) {
      const box = await page.locator(part).boundingBox();
      expect.soft({ x: box.x, width: box.width }, `${part} at ${screen}`).toEqual({ x, width });
    }
  }
});
