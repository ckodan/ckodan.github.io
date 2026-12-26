// Tests the real page in Chrome. Run with: npm run test:page
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test, expect } = require("@playwright/test");

const PAGE = pathToFileURL(path.join(__dirname, "..", "index.html")).href;

let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Skip the icon font, so the tests don't need the internet
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(PAGE);
});

test.afterEach(() => {
  expect(errors).toEqual([]);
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
    for (const row of names) await fill(`c-${column}-f-${row}`, index + 1);
    await fill(`max-c-${column}-f-one`, 20 + index);
    await fill(`min-c-${column}-f-one`, 10);
    for (const row of names.slice(0, 5)) await fill(`big-c-${column}-f-${row}`, 10 * (index + 1));
  }
  expect(await page.locator("input").count()).toBe(filled);

  for (const [index, column] of names.entries()) {
    const n = index + 1;
    await expect(page.locator(`#c-${column}-score`)).toHaveText(String(6 * n));
    await expect(page.locator(`#maxMin-c-${column}-score`)).toHaveText(String((10 + index) * n));
    await expect(page.locator(`#big-c-${column}-score`)).toHaveText(String(50 * n));
  }
  // 126 from the rows, 280 from MAX/MIN, 1050 from the big scores
  await expect(page.locator("#final-score")).toHaveText("1456");
});
