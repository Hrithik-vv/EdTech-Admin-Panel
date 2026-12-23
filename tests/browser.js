import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
const data = mkdtempSync(tmpdir() + "/EdTech-ui-");
const server = spawn(process.execPath, ["run.js"], {
  env: {
    ...process.env,
    DEMO: "true",
    NODE_ENV: "test",
    DATA_DIR: data,
    SMTP_URL: "",
    PORT: "5000",
  },
  stdio: "inherit",
});
const home = "http://localhost:5173/",
  site = "http://localhost:5174/";
let browser;
try {
  for (let n = 0; n < 120; n++) {
    try {
      if ((await fetch("http://localhost:5000/api/health")).ok) break;
    } catch {}
    await wait(250);
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  const errors = [];
  async function page(url, width = 1350) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    p.setDefaultTimeout(9000);
    await p.goto(url);
    return p;
  }
  const text = (p, n) => p.getByText(n, { exact: true }).first();
  const click = (p, n) => text(p, n).click();
  const label = (p, n) => p.getByLabel(n, { exact: false }).first();
  const see = (p, n) => text(p, n).waitFor();
  const demo = async (p, n) => {
    await click(p, "Local demo accounts");
    await click(p, n);
  };
  const a = await page(home),
    s = await page(site, 390);
  await s.getByPlaceholder("Search courses").fill("zzzzz");
  await see(s, "No courses found");
  await click(s, "Clear filters");
  let loginCount = 0;
  await a.route("**/api/login", async (route) => {
    loginCount++;
    await wait(300);
    await route.continue();
  });
  await label(a, "Email address").fill("owner@edtech.test");
  await a.locator("input[type=password]").fill("Studio!2026");
  await a.locator("form").evaluate((f) => {
    f.requestSubmit();
    f.requestSubmit();
  });
  await see(a, "Dashboard");
  assert.equal(loginCount, 1);
  console.log("Signed in as owner, duplicate submissions suppressed");
  await click(a, "New course");
  await label(a, "Course title").fill("Creative writing");
  await label(a, "Category").selectOption({ label: "Design" });
  await label(a, "Instructor").selectOption({ label: "Arun Das" });
  await label(a, "Difficulty").selectOption({ label: "Beginner" });
  await label(a, "Course summary").fill("Write a short story");
  await click(a, "Save draft");
  await click(a, "Edit modules");
  for (let i = 0; i < 5; i++) {
    const m = a.locator("details.module").nth(i);
    if (i) await m.locator("summary").click();
    await m
      .locator("input")
      .first()
      .fill("Unit " + (i + 1));
    if (i === 4) {
      await click(a, "Publish");
      await see(a, "Complete module 5");
    }
    if (i === 2) {
      await m.locator("select").selectOption("Video");
      await m.locator("input").nth(1).fill("http://localhost:5174/missing.mp4");
    } else await m.locator("textarea").fill("Read and practise exercise " + i);
  }
  await click(a, "Publish");
  await see(a, "Creative writing");
  console.log("Draft validation and publication passed");
  await s.reload();
  await click(s, "Creative writing");
  await click(s, "Sign in to enrol");
  await demo(s, "student");
  await click(s, "Enrol");
  await click(s, "Continue");
  for (let n = 1; n <= 2; n++) {
    await click(s, "Mark complete");
    await see(s, 20 * n + "%");
    if (n === 1) await click(s, "Continue");
  }
  await s.reload();
  await see(s, "40%");
  await click(s, "Continue");
  await see(
    s,
    "Unable to load this resource. Retry or open the original link.",
  );
  await click(s, "Retry");
  await see(
    s,
    "Unable to load this resource. Retry or open the original link.",
  );
  await click(s, "Report issue");
  await label(s, "Subject").fill("Help with a sentence");
  await label(s, "Topic").selectOption("Course");
  await label(s, "Describe the issue").fill("Can you clarify this exercise?");
  await click(s, "Submit ticket");
  await see(s, "Can you clarify this exercise?");
  console.log("Student progress and ticket creation passed");
  await a.goto(home + "#tickets");
  await a.reload();
  await a
    .getByText(/#4 Help with a sentence/)
    .first()
    .click();
  await label(a, "Reply").fill("Please check the introduction.");
  await label(a, "Status").selectOption("Resolved");
  await click(a, "Save update");
  await see(a, "Please check the introduction.");
  await s.reload();
  await click(s, "Confirm and close");
  await see(s, "Create follow-up ticket");
  await s.getByTitle("Dark theme", { exact: true }).click();
  await s.reload();
  await see(s, "Create follow-up ticket");
  assert.equal(await s.locator("html").getAttribute("data-theme"), "dark");
  assert.equal(
    await s.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  console.log("Ticket resolution and theme persistence passed");
  await a.getByTitle("Dark theme", { exact: true }).click();
  await a.reload();
  await see(a, "Back to tickets");
  assert.equal(await a.locator("html").getAttribute("data-theme"), "dark");
  await a.goto(home + "#reports");
  const dl = a.waitForEvent("download");
  await click(a, "Export CSV");
  assert.match(
    readFileSync(await (await dl).path(), "utf8"),
    /Creative writing/,
  );
  const i = await page(home, 390);
  await demo(i, "instructor");
  await see(i, "My courses");
  await i.getByLabel("Open menu").click();
  assert.equal(await i.locator("nav a").count(), 2);
  await i.goto(home + "#settings");
  await see(i, "Access denied");
  console.log("CSV export and mobile RBAC passed");
  for (const path of [
    "dashboard",
    "courses",
    "editor",
    "categories",
    "users",
    "roles",
    "tickets",
    "feedback",
    "faqs",
    "profile",
    "reports",
    "settings",
    "activity",
  ]) {
    await a.goto(home + "#" + path);
    await wait(200);
    assert.ok(await a.locator("main h1").count(), path);
  }
  assert.deepEqual(errors, []);
  console.log("All staff routes rendered. No browser exceptions.");
} finally {
  await browser?.close();
  server.kill();
  await wait(350);
  rmSync(data, { recursive: true, force: true });
}
