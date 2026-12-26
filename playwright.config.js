// Settings for the page tests
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests",
  testMatch: "*.spec.js",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  // Use the Chrome that is already installed, instead of downloading a browser
  use: { channel: "chrome" },
});
