import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { groupReport } from "../shared/rules.js";
import { once } from "node:events";
const dir = mkdtempSync(tmpdir() + "/EdTech-test-"),
  port = 19000 + Math.floor(Math.random() * 9500);
const server = spawn(process.execPath, ["api/server.js"], {
  env: {
    ...process.env,
    DATA_DIR: dir,
    NODE_ENV: "test",
    SMTP_URL: "",
    DEMO: "true",
    PORT: port,
    HOST: "127.0.0.1",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
before(async () => {
  await once(server.stdout, "data");
});
after(async () => {
  server.kill();
  await once(server, "exit");
  rmSync(dir, { recursive: true, force: true });
});
const pass = "Studio!2026";
function session(app = "admin") {
  let cookie = "";
  async function call(path = "state", data, expected = 200) {
    const r = await fetch("http://127.0.0.1:" + port + "/api/" + path, {
      method: data ? "POST" : "GET",
      headers: { cookie, "content-type": "application/json", "X-App": app },
      body: JSON.stringify(data),
    });
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const v = await r.json();
    assert.equal(r.status, expected, path + " " + (v.error || r.status));
    return v;
  }
  call.login = (name, password = pass, code = 200) =>
    call("login", { email: name + "@edtech.test", password }, code);
  return call;
}
const a = session(),
  i = session(),
  s = session("public"),
  s2 = session("public"),
  support = session(),
  guest = session("public");
let c, draft, course, cat, agent, student, mod, t;
test("T01, T02, T03, T30, T31: login, setup link, password reset, revocation, audit", async () => {
  await a.login("owner", "wrong", 401);
  await a.login("owner");
  await a("user", { email: "test@edtech.test", role: "Student", name: "Test" });
  const p = session("public");
  await p("forgot", { email: "test@edtech.test" });
  const code = readFileSync(dir + "/outbox.txt", "utf8")
    .trim()
    .split("/")
    .pop();
  const reset = { code, password: pass, confirm: pass };
  await p("reset", reset);
  await p("reset", reset, 400);
  await p.login("test");
  const id = (await p()).me.id;
  await a("user", { id, role: "Student", blocked: true });
  assert.equal((await p()).me, null);
  await p.login("test", pass, 401);
  assert.ok((await a()).log[0].target.includes("Blocked"));
  await i.login("instructor");
  await s.login("student");
  await s2.login("learner");
  await support.login("support");
  agent = (await support()).me.id;
  student = (await s()).me.id;
  await p.login("learner");
  await p("logout", {});
  assert.equal((await p()).me, null);
  await a("user", { id: (await a()).me.id, role: "Admin" }, 400);
});
test("T04, T05, T32: category uniqueness, draft isolation and permissions", async () => {
  await a("category", { name: "Test category", active: true });
  await a("category", { name: " TEST CATEGORY ", active: true }, 400);
  cat = (await a()).categories.at(-1);
  course = (
    await i("course", { draft: { title: "Test class", category: cat.id } })
  ).id;
  c = (await i()).courses.find((c) => c.id === course);
  draft = c.draft;
  assert.equal(draft.modules.length, 5);
  await support("course", { id: course, draft, publish: true }, 403);
  const other = session();
  await other.login("faculty");
  await other("course", { id: course, draft }, 403);
  assert.ok(!(await guest()).courses.some((x) => x.id === course));
  await s("category", { name: "A" }, 403);
  await a("category", { id: cat.id, remove: true }, 400);
});
test("T06–T08, T33: publish exactly five, reject invalid submissions, retain live copy", async () => {
  draft.level = "Beginner";
  draft.summary = "Short description";
  draft.modules.forEach((m, j) => {
    m.title = "Lesson " + j;
    m.body = j === 4 ? "" : "Content";
  });
  const pub = () => ({ id: course, draft, publish: true });
  await a("course", pub(), 400);
  draft.modules[4].body = "Last";
  await a("course", pub());
  draft.modules.push(draft.modules[0]);
  await a("course", pub(), 400);
  draft.modules.pop();
  draft.modules[0].position = 2;
  await a("course", pub(), 400);
  draft.modules[0].position = 1;
  draft.title = "Revision";
  await i("course", { id: course, draft });
  const live = async () =>
    (await guest()).courses.find((x) => x.id === course).live;
  assert.equal((await live()).title, "Test class");
  await a("course", pub());
  assert.equal((await live()).title, "Revision");
  assert.ok(!(await live()).modules[0].body);
});
test("T10, T11, T12, T09: category visibility, duplicate enrolment, stable progress", async () => {
  await a("category", { ...cat, active: false });
  await s("enrol", { course }, 403);
  await a("category", cat);
  await guest("enrol", { course }, 401);
  for (let k = 0; k < 2; k++) await s("enrol", { course });
  const progress = async () =>
    (await s()).enrolments.filter((e) => e.course === course);
  assert.equal((await progress()).length, 1);
  for (const m of draft.modules.slice(0, 2))
    await s("complete", { course, module: m.id });
  mod = draft.modules[1].id;
  draft.modules.reverse().forEach((m, j) => (m.position = j + 1));
  await a("course", { id: course, draft, publish: true });
  assert.equal((await progress())[0].done.length, 2);
  assert.ok((await progress())[0].done.includes(mod));
  for (const m of draft.modules) await s("complete", { course, module: m.id });
  assert.ok((await progress())[0].finished);
  assert.equal((await progress())[0].done.length, 5);
});
test("T13, T34–T36: FAQ scopes and access", async () => {
  for (const scope of ["General", "Course", "Module"]) {
    const f = {
      scope,
      q: "Question " + scope,
      a: "Answer",
      visible: true,
      order: 2,
      course,
      module: mod,
    };
    await a("faq", f);
    const saved = (await a()).faqs.at(-1);
    assert.equal((await s()).faqs.at(-1).q, f.q);
    assert.equal(
      (await s2()).faqs.some((x) => x.q === f.q),
      scope !== "Module",
    );
    if (scope === "General") assert.equal(saved.course, "");
    await a("faq", { ...saved, visible: false });
    assert.ok(!(await s()).faqs.some((x) => x.q === f.q));
  }
  await a("faq", { scope: "Module", q: "Bad", course, module: "x" }, 404);
});
test("T14, T15, T20, T21, T37: staff notes, owner privacy, alerts and resolution", async () => {
  const count = (await support()).tickets.length;
  t = (
    await s("ticket", {
      course,
      module: mod,
      subject: "Issue",
      text: "Help",
      topic: "Technical",
    })
  ).id;
  assert.equal((await support()).tickets.length, count + 1);
  await s2("reply", { id: t, text: "private" }, 403);
  await support("reply", { id: t, agent, text: "Internal", internal: true });
  assert.equal((await s()).tickets[0].messages.length, 1);
  await support("reply", {
    id: t,
    status: "Waiting for student",
    text: "Explain",
  });
  await s("reply", { id: t, text: "More detail" });
  const alert = (await support()).alerts[0];
  assert.equal(alert.ticket, t);
  await support("seen", { id: alert.id });
  assert.ok((await support()).alerts[0].read);
  await a("settings", { ...(await a()).settings, alerts: false });
  await s("reply", { id: t, text: "No alert" });
  assert.equal((await support()).alerts.length, 1);
  for (const status of ["Open", "Closed"]) {
    await support("reply", { id: t, status: "Resolved", text: "Fixed" });
    await s("reply", {
      id: t,
      status,
      text: status === "Open" ? "Reopen" : "",
    });
    assert.equal((await s()).tickets[0].status, status);
  }
  await s("reply", { id: t, text: "More" }, 400);
});
test("T16, T17, T25, T26: private feedback, recalculated ratings and report counts", async () => {
  await s("feedback", { course, text: "Private", topic: "Content" });
  assert.equal((await guest()).feedback.length, 0);
  assert.equal((await support()).feedback[0].text, "Private");
  await s2("enrol", { course });
  await s("rating", { course, score: 4 });
  await s2("rating", { course, score: 5 });
  const report = async (k) => groupReport(await a(), k, "", "", "", course)[1];
  assert.equal((await report("Ratings")).at(-1), "4.5");
  await s("rating", { course, score: 3 });
  assert.equal((await report("Ratings")).at(-1), "4.0");
  await a("moderate", {
    id: (await s()).reviews.find(
      (x) => x.course === course && x.user === student,
    ).id,
    hidden: true,
    reason: "Test",
  });
  assert.equal((await report("Ratings")).at(-1), "5.0");
  assert.equal((await report("Enrolments")).at(-1), 2);
  assert.equal((await report("Completions")).at(-1), 1);
  assert.equal((await support()).enrolments.length, 0);
});
test("T23, T24, T38: profile, protected fields, settings", async () => {
  await support("profile", { role: "Admin", name: "No" }, 403);
  await support("profile", { name: "New agent" });
  assert.equal((await support()).me.name, "New agent");
  await a("settings", { name: "Studio", email: "bad" }, 400);
  await a("settings", {
    name: "Studio",
    email: "mail@studio.test",
    alerts: true,
  });
  assert.equal((await guest()).settings.name, "Studio");
  const admin = session();
  await admin.login("admin");
  await admin("settings", {}, 403);
});
test("T19: archive retains read access and prevents new enrolment", async () => {
  await a("lifecycle", { id: course, mode: "archive" });
  assert.ok(!(await guest()).courses.some((c) => c.id === course));
  assert.ok(
    (await s()).courses.find((c) => c.id === course).live.modules[0].body,
  );
  await s("complete", { course, module: mod }, 403);
});
test("File access follows publication and enrolment", async () => {
  const img = await a("upload", {
    kind: "cover",
    data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/LxoAAAAASUVORK5CYII=",
  });
  await a("upload", { kind: "PDF", data: "YWJj" }, 400);
  const pdf = await a("upload", {
    kind: "PDF",
    data: Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
  });
  const item = (await a()).courses[0];
  item.draft.cover = img.id;
  item.draft.modules[0].type = "PDF";
  item.draft.modules[0].body = pdf.id;
  await a("course", { id: item.id, draft: item.draft, publish: true });
  const url = "http://127.0.0.1:" + port + "/api/file?app=public&id=";
  assert.equal((await fetch(url + img.id)).status, 200);
  assert.equal((await fetch(url + pdf.id)).status, 403);
  await s("enrol", { course: item.id });
  const r = await fetch("http://127.0.0.1:" + port + "/api/login", {
    method: "POST",
    headers: { "x-app": "public", "content-type": "application/json" },
    body: JSON.stringify({ email: "student@edtech.test", password: pass }),
  });
  const file = await fetch(url + pdf.id, {
    headers: { cookie: r.headers.get("set-cookie").split(";")[0] },
  });
  assert.equal(file.status, 200);
  assert.equal(file.headers.get("content-type"), "application/pdf");
});
test("T02 and T30: expired sessions and reset links are unusable", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const x = session("public");
  await x.login("learner");
  await x("forgot", { email: "learner@edtech.test" });
  const code = readFileSync(dir + "/outbox.txt", "utf8")
    .trim()
    .split("/")
    .pop();
  const db = new DatabaseSync(dir + "/EdTech.sqlite");
  const snapshot = JSON.parse(
    db.prepare("SELECT body FROM academy").get().body,
  );
  for (const item of [...snapshot.sessions, ...snapshot.links])
    item.until = Date.now() - 1;
  db.prepare("UPDATE academy SET body=? WHERE k=1").run(
    JSON.stringify(snapshot),
  );
  db.close();
  assert.equal((await x()).me, null);
  await x("reset", { code, password: pass, confirm: pass }, 400);
});
