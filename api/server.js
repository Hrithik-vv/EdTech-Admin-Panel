import express from "express";
import helmet from "helmet";
import mail from "nodemailer";
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  db,
  id,
  now,
  hash,
  matches,
  token,
  digest,
  save,
  read,
  root,
  demo,
  modules,
} from "./store.js";
import {
  roles,
  norm,
  complete,
  states,
  levels,
  types,
  scopes,
  groupReport,
} from "../shared/rules.js";
const app = express(),
  env = process.env;
const serveApps = env.SERVE_APPS === "true";
const extOrigin = env.RENDER_EXTERNAL_URL?.replace(/\/$/, "");
const origins = [
  (env.ADMIN_URL || (serveApps && extOrigin) || "http://localhost:5173").replace(/\/$/, ""),
  (env.PUBLIC_URL || (serveApps && extOrigin) || "http://localhost:5174").replace(/\/$/, ""),
];
const appUrls = [
  serveApps && !env.ADMIN_URL && extOrigin ? extOrigin + "/admin" : origins[0],
  origins[1],
];
const postbox = env.SMTP_URL ? mail.createTransport(env.SMTP_URL) : null;
if (!demo && (!postbox || !env.MAIL_FROM))
  throw Error("Configure SMTP_URL and MAIL_FROM");
function check(ok, msg = "Permission denied", status = 403) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}
const valid = (ok, msg = "Check the required fields") => check(ok, msg, 400);
const str = (s, len = 200, optional = false) => {
  valid(
    typeof s === "string" && s.trim().length <= len && (optional || s.trim()),
    "Enter " + (optional ? "up to " : "1 to ") + len + " characters",
  );
  return s.trim();
};
function email(s) {
  valid(
    typeof s === "string" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) &&
      s.length <= 254,
    "Enter a valid email",
  );
  return norm(s);
}
const pick = (s, list) => {
  valid(list.includes(s), "Choose a valid option");
  return s;
};
const get = (list, key) => {
  const x = list.find((y) => y.id === key);
  check(x, "Record unavailable", 404);
  return x;
};
const safe = ({ id, name, role, email, blocked, photo }) => ({
  id,
  name,
  role,
  email,
  blocked,
  photo,
});
const throttle = new Map();
if (serveApps) app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: serveApps
      ? {
          directives: {
            defaultSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:", "http:"],
            mediaSrc: ["'self'", "data:", "https:", "http:"],
            frameSrc: ["'self'", "https:", "http:"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'", "data:"],
          },
        }
      : undefined,
  }),
);
app.use("/api", (req, res, next) => {
  const o = req.headers.origin;
  if (o && !origins.includes(o)) return res.sendStatus(403);
  res.set({
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": o || origins[0],
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type,X-App",
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    Vary: "Origin",
  });
  if (req.method === "OPTIONS") return res.sendStatus(204);
  if (
    req.method === "POST" &&
    (!["admin", "public"].includes(req.headers["x-app"]) ||
      (o && o !== origins[req.headers["x-app"] === "admin" ? 0 : 1]))
  )
    return res.sendStatus(403);
  next();
});
app.use(express.json({ limit: "9mb" }));
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.all("/api/:action", async (req, res) => {
  const d = read(),
    b = req.body || {},
    action = req.params.action,
    staff = (req.headers["x-app"] || req.query.app) === "admin";
  const cookie = staff ? "EdTechStaff" : "EdTechStudent";
  const sid = digest(
    req.headers.cookie
      ?.split("; ")
      .find((s) => s.startsWith(cookie + "="))
      ?.split("=")[1] || "",
  );
  d.sessions = d.sessions.filter((s) => s.until > Date.now());
  d.links = d.links.filter((s) => s.until > Date.now());
  const me = d.users.find(
    (u) =>
      u.id === d.sessions.find((s) => s.key === sid)?.user &&
      !u.blocked &&
      (u.role !== "Student") === staff,
  );
  const owner = me?.role === roles[0],
    admin = owner || me?.role === roles[1],
    teacher = me?.role === roles[2],
    support = admin || me?.role === roles[3],
    student = me?.role === roles[4];
  const mine = (x) => me && x.user === me.id;
  const enrolled = (c) =>
    student && d.enrolments.find((e) => mine(e) && e.course === c.id);
  const visible = (c) =>
    c.live &&
    !c.archived &&
    !c.unlisted &&
    d.categories.some((x) => x.id === c.live.category && x.active);
  const assigned = (c) => admin || (teacher && c.draft.instructor === me.id);
  const accessible = (c) => c.live && (visible(c) || enrolled(c));
  const course = (k) => get(d.courses, k);
  const file = (k) =>
    db.prepare("SELECT owner,mime FROM files WHERE id=?").get(k);
  const audit = (what, target) =>
    d.log.unshift({ id: id(), user: me.id, date: now(), what, target });
  const revoke = (u) => {
    d.sessions = d.sessions.filter((s) => s.user !== u.id);
    d.links = d.links.filter((s) => s.user !== u.id);
  };
  const issue = (u) => {
    const raw = token(),
      url = appUrls[u.role === "Student" ? 1 : 0] + "/#reset/" + raw;
    d.links = d.links.filter((l) => l.user !== u.id);
    d.links.push({ user: u.id, key: digest(raw), until: Date.now() + 1800000 });
    if (postbox)
      postbox
        .sendMail({
          from: env.MAIL_FROM,
          to: u.email,
          subject: "Set your password",
          text: "Open this link within 30 minutes to set your password. " + url,
        })
        .catch((e) => console.error("Mail delivery error", e.code));
    else
      appendFileSync(root + "/outbox.txt", u.email + " " + url + "\n", {
        mode: 0o600,
      });
  };
  const finish = (v = { ok: true }) => {
    save(d);
    res.json(v);
  };
  if (action === "file") {
    const k = req.query.id;
    valid(typeof k === "string");
    check(
      me?.photo === k ||
        d.courses.some((c) => {
          const can = (v) =>
            v &&
            (v.cover === k ||
              v.modules.some((m) => m.type === "PDF" && m.body === k));
          return (
            (assigned(c) && can(c.draft)) ||
            (accessible(c) &&
              (c.live.cover === k || (enrolled(c) && can(c.live))))
          );
        }) ||
        (staff && me && file(k)?.owner === me.id),
    );
    const f = db.prepare("SELECT * FROM files WHERE id=?").get(k);
    check(f, "File unavailable", 404);
    if (f.mime === "application/pdf") {
      res.removeHeader("X-Frame-Options");
      res.set(
        "Content-Security-Policy",
        "default-src 'none'; frame-ancestors " + origins.join(" "),
      );
    }
    return res.type(f.mime).send(Buffer.from(f.body));
  }
  if (action === "state") {
    const a = staff && me;
    const courses = d.courses
      .filter((c) => (staff ? assigned(c) : accessible(c)))
      .map((c) => {
        if (a) return { ...c, history: c.history.map((h) => h.date) };
        const { id, art, live, archived } = c;
        return {
          id,
          art,
          archived: archived || c.unlisted,
          listed: !!visible(c),
          live: {
            ...live,
            modules: live.modules.map((m) =>
              enrolled(c) ? m : { id: m.id, title: m.title },
            ),
          },
        };
      });
    const enrolments = d.enrolments.filter(
      (e) =>
        admin ||
        (teacher && assigned(course(e.course))) ||
        (student && mine(e)),
    );
    const tickets = d.tickets
      .filter((t) => support || (student && mine(t)))
      .map((t) =>
        support ? t : { ...t, messages: t.messages.filter((m) => !m.internal) },
      );
    const reviews = d.reviews
      .filter(
        (r) =>
          admin ||
          (!staff && accessible(course(r.course)) && (!r.hidden || mine(r))),
      )
      .map((r) => (admin ? r : { ...r, reason: undefined }));
    const feedback = d.feedback.filter((x) => support || (student && mine(x)));
    const users = d.users
      .filter(
        (u) =>
          admin ||
          (a &&
            ((teacher && enrolments.some((e) => e.user === u.id)) ||
              support)) ||
          courses.some((c) => c.live?.instructor === u.id) ||
          reviews.some((r) => r.user === u.id) ||
          tickets.some((t) => t.messages.some((m) => m.user === u.id)),
      )
      .map((u) => (admin ? safe(u) : { id: u.id, name: u.name, role: u.role }));
    return res.json({
      demo,
      me: me ? safe(me) : null,
      settings: d.settings,
      users,
      courses,
      categories: d.categories.filter((c) => admin || teacher || c.active),
      enrolments,
      tickets,
      reviews,
      feedback,
      alerts: d.alerts.filter(mine),
      log: admin ? d.log : [],
      faqs: d.faqs.filter(
        (f) =>
          admin ||
          (!staff &&
            f.visible &&
            (f.scope === "General" ||
              (f.scope === "Course" && visible(course(f.course))) ||
              (f.scope === "Module" && enrolled(course(f.course))))),
      ),
    });
  }
  check(req.method === "POST", "Method unavailable", 405);
  if (["login", "forgot", "reset", "password"].includes(action)) {
    if (action === "login" || action === "forgot") email(b.email);
    const key = req.ip + action + norm(b.email);
    const r = throttle.get(key) || { n: 0, end: 0 };
    if (Date.now() > r.end) {
      r.end = Date.now() + 60000;
      r.n = 0;
    }
    throttle.set(key, r);
    check(++r.n <= 8, "Too many attempts. Try again in one minute.", 429);
    const u = d.users.find(
      (x) =>
        x.email === norm(b.email) &&
        !x.blocked &&
        (x.role !== "Student") === staff,
    );
    if (action === "forgot") {
      email(b.email);
      if (u) issue(u);
      return finish();
    }
    if (action === "login") {
      valid(
        typeof b.password === "string" && b.password.length <= 256,
        "Check your password",
      );
      const ok = matches(b.password, u?.pass || d.users[0].pass);
      check(u && ok, "Email or password is incorrect.", 401);
      throttle.delete(key);
      const raw = token();
      d.sessions = d.sessions.filter((s) => s.key !== sid);
      d.sessions.push({
        key: digest(raw),
        user: u.id,
        until: Date.now() + 28800000,
      });
      res.cookie(cookie, raw, {
        httpOnly: true,
        secure: !demo || origins[0].startsWith("https:"),
        sameSite: "lax",
        maxAge: 28800000,
        path: "/api",
      });
      return finish();
    }
    valid(
      typeof b.password === "string" &&
        b.password.length >= 10 &&
        b.password.length <= 256 &&
        b.password === b.confirm,
      "Use matching passwords of 10 to 256 characters",
    );
    const target =
      action === "reset"
        ? d.users.find(
            (x) =>
              !x.blocked &&
              d.links.some(
                (l) => l.key === digest(String(b.code)) && l.user === x.id,
              ) &&
              (x.role !== "Student") === staff,
          )
        : me;
    valid(target, "Link expired or already used. Request a new link.");
    if (action === "password")
      valid(
        matches(String(b.current), target.pass),
        "Current password is incorrect",
      );
    target.pass = hash(b.password);
    revoke(target);
    return finish();
  }
  check(me, "Please sign in again.", 401);
  switch (action) {
    case "logout":
      d.sessions = d.sessions.filter((s) => s.key !== sid);
      res.clearCookie(cookie, { path: "/api" });
      break;
    case "profile": {
      check(
        staff &&
          b.email === undefined &&
          b.role === undefined &&
          b.blocked === undefined,
      );
      me.name = str(b.name, 80);
      if (b.photo)
        valid(
          file(b.photo)?.owner === me.id &&
            file(b.photo).mime.startsWith("image/"),
        );
      me.photo = b.photo || "";
      break;
    }
    case "upload": {
      check(admin || teacher || (staff && b.kind === "photo"));
      const buf = Buffer.from(String(b.data), "base64"),
        k = id();
      const mime =
        buf.subarray(0, 5).toString() === "%PDF-"
          ? "application/pdf"
          : buf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
            ? "image/png"
            : buf.subarray(0, 3).toString("hex") === "ffd8ff"
              ? "image/jpeg"
              : "";
      valid(
        mime &&
          buf.length <= 5242880 &&
          (b.kind === "PDF") === (mime === "application/pdf"),
        "Choose a valid JPG, PNG or PDF up to 5 MB",
      );
      db.prepare("INSERT INTO files VALUES(?,?,?,?)").run(k, me.id, mime, buf);
      return res.json({ id: k });
    }
    case "user": {
      check(admin);
      const u = b.id
        ? get(d.users, b.id)
        : {
            id: id(),
            name: str(b.name, 80),
            email: email(b.email),
            pass: hash(token()),
          };
      const role = pick(b.role, roles);
      check(owner || (role === "Student" && (!b.id || u.role === "Student")));
      valid(
        !d.users.some((x) => x.id !== u.id && x.email === u.email),
        "Email already registered",
      );
      valid(
        (role === "Super Admin" && !b.blocked) ||
          d.users.some(
            (x) => x.id !== u.id && x.role === "Super Admin" && !x.blocked,
          ),
        "Keep one active Super Admin",
      );
      if (!b.id) {
        d.users.push(u);
        issue({ ...u, role });
      } else revoke(u);
      u.role = role;
      u.blocked = !!b.blocked;
      audit(
        b.id ? "Updated account" : "Created account",
        u.email + " / " + role + (u.blocked ? " / Blocked" : ""),
      );
      break;
    }
    case "settings":
      check(owner);
      d.settings = {
        name: str(b.name, 60),
        email: email(b.email),
        alerts: !!b.alerts,
      };
      audit("Updated settings", JSON.stringify(d.settings));
      break;
    case "category": {
      check(admin);
      const x = b.id ? get(d.categories, b.id) : { id: id() };
      if (b.remove) {
        valid(
          !d.courses.some(
            (c) => c.draft.category === x.id || c.live?.category === x.id,
          ),
          "Reassign linked courses first",
        );
        d.categories = d.categories.filter((c) => c !== x);
      } else {
        const name = str(b.name, 80);
        valid(
          !d.categories.some((y) => y !== x && norm(y.name) === norm(name)),
          "Category already exists",
        );
        Object.assign(x, {
          name,
          description: str(b.description || "", 600, true),
          active: !!b.active,
        });
        if (!b.id) d.categories.push(x);
      }
      audit(b.remove ? "Removed category" : "Saved category", x.name);
      break;
    }
    case "course": {
      const c = b.id
        ? course(b.id)
        : {
            id: id(),
            art: d.courses.length % 4,
            history: [],
            draft: { modules: modules(), instructor: teacher ? me.id : "" },
          };
      check(assigned(c));
      const x = b.draft,
        old = c.draft;
      valid(x && typeof x === "object");
      const title = str(x.title, 120),
        cat = get(d.categories, x.category);
      valid(cat.active || old.category === cat.id, "Select an active category");
      valid(
        !d.courses.some(
          (y) =>
            y !== c &&
            [y.live, y.draft].some(
              (v) =>
                v && v.category === cat.id && norm(v.title) === norm(title),
            ),
        ),
        "Title already used in this category",
      );
      const instructor = x.instructor || old.instructor;
      check(admin || instructor === me.id);
      if (instructor)
        valid(
          get(d.users, instructor).role === "Instructor",
          "Choose an instructor",
        );
      const draft = {
        title,
        category: cat.id,
        instructor,
        summary: str(x.summary || "", 4000, true),
        level: x.level ? pick(x.level, levels) : "",
        cover: x.cover || "",
        modules: old.modules,
      };
      if (draft.cover && draft.cover !== old.cover)
        valid(
          file(draft.cover)?.owner === me.id &&
            file(draft.cover).mime.startsWith("image/"),
        );
      if (x.modules !== undefined) {
        valid(
          Array.isArray(x.modules) &&
            x.modules.length === 5 &&
            new Set(x.modules.map((m) => m.id)).size === 5,
          "Exactly five unique modules required",
        );
        draft.modules = x.modules.map((m, i) => {
          const prev = get(old.modules, m.id);
          valid(m.position === i + 1, "Use positions 1 to 5 once each");
          const type = pick(m.type, types),
            body = str(m.body, 50000, true);
          if (body && type === "Video")
            valid(
              /^https?:\/\/[^\s]+$/i.test(body) && URL.canParse(body),
              "Check video URL in module " + (i + 1),
            );
          if (body && type === "PDF")
            valid(
              file(body)?.mime === "application/pdf" &&
                (file(body).owner === me.id ||
                  (prev.body === body && prev.type === "PDF")),
              "Upload PDF for module " + (i + 1),
            );
          return {
            id: prev.id,
            position: i + 1,
            title: str(m.title, 150, true),
            type,
            body,
          };
        });
      }
      c.draft = draft;
      c.updated = now();
      if (!b.id) d.courses.push(c);
      if (b.publish) {
        check(admin);
        valid(
          !c.archived &&
            cat.active &&
            draft.summary &&
            draft.level &&
            instructor &&
            !get(d.users, instructor).blocked,
          "Check status, category, summary, level and instructor",
        );
        const missing = draft.modules.filter((m) => !complete(m));
        valid(
          !missing.length,
          "Complete module " + missing.map((m) => m.position).join(", "),
        );
        if (c.live) c.history.unshift({ date: c.published, version: c.live });
        c.live = structuredClone(draft);
        c.published = c.updated;
        c.unlisted = false;
        audit("Published course", title);
      }
      return finish({ id: c.id });
    }
    case "lifecycle": {
      check(admin);
      const c = course(b.id);
      if (b.mode === "delete") {
        valid(!c.live, "Archive a published course instead");
        d.courses = d.courses.filter((y) => y !== c);
        d.faqs = d.faqs.filter((f) => f.course !== c.id);
      } else {
        valid(c.live);
        c.archived = pick(b.mode, ["archive", "restore"]) === "archive";
        c.unlisted = true;
      }
      audit(b.mode, c.draft.title);
      break;
    }
    case "enrol":
    case "complete": {
      check(student);
      const c = course(b.course);
      if (action === "enrol") {
        check(visible(c));
        if (!enrolled(c))
          d.enrolments.push({
            course: c.id,
            user: me.id,
            date: now(),
            done: [],
          });
      } else {
        const e = enrolled(c);
        check(e && !c.archived && !c.unlisted);
        get(c.live.modules, b.module);
        if (!e.done.includes(b.module)) e.done.push(b.module);
        if (e.done.length === 5 && !e.finished) e.finished = now();
      }
      break;
    }
    case "faq": {
      check(admin);
      const f = b.id ? get(d.faqs, b.id) : { id: id() },
        scope = pick(b.scope, scopes);
      const cid = scope === "General" ? "" : course(b.course).id,
        mid =
          scope === "Module" ? get(course(cid).draft.modules, b.module).id : "";
      const q = str(b.q, 300);
      valid(
        !d.faqs.some(
          (y) =>
            y !== f &&
            y.course === cid &&
            y.module === mid &&
            norm(q) === norm(y.q),
        ),
        "Question already exists in this group",
      );
      valid(Number.isInteger(+b.order) && +b.order >= 0);
      Object.assign(f, {
        scope,
        course: cid,
        module: mid,
        q,
        a: str(b.a, 4000),
        order: +b.order,
        visible: !!b.visible,
      });
      if (!b.id) d.faqs.push(f);
      break;
    }
    case "rating":
    case "feedback": {
      const c = course(b.course);
      check(enrolled(c) && !c.archived && !c.unlisted);
      if (action === "feedback")
        d.feedback.unshift({
          id: id(),
          user: me.id,
          course: c.id,
          topic: str(b.topic),
          text: str(b.text, 4000),
          status: "New",
          date: now(),
        });
      else {
        const r = d.reviews.find((x) => mine(x) && x.course === c.id);
        if (b.remove) d.reviews = d.reviews.filter((x) => x !== r);
        else {
          const x = {
            score: pick(+b.score, [1, 2, 3, 4, 5]),
            comment: str(b.comment || "", 2000, true),
          };
          if (r) Object.assign(r, x);
          else
            d.reviews.push({
              ...x,
              id: id(),
              user: me.id,
              course: c.id,
              date: now(),
            });
        }
      }
      break;
    }
    case "moderate": {
      check(admin);
      const r = get(d.reviews, b.id);
      r.hidden = !!b.hidden;
      r.reason = b.hidden ? str(b.reason) : "";
      audit("Review moderation", r.id + " " + r.reason);
      break;
    }
    case "followup":
      check(support);
      get(d.feedback, b.id).status = pick(b.status, [
        "New",
        "In review",
        "Addressed",
      ]);
      break;
    case "ticket": {
      check(student);
      if (b.course) check(accessible(course(b.course)));
      if (b.module)
        check(
          enrolled(course(b.course)) &&
            get(course(b.course).live.modules, b.module),
        );
      const t = {
        id: id(),
        number: d.tickets.length + 1,
        topic: str(b.topic),
        subject: str(b.subject),
        user: me.id,
        course: b.course || "",
        module: b.module || "",
        priority: "Normal",
        agent: "",
        status: "Open",
        date: now(),
        messages: [{ user: me.id, text: str(b.text, 4000), date: now() }],
      };
      d.tickets.unshift(t);
      return finish({ id: t.id });
    }
    case "reply": {
      const t = get(d.tickets, b.id);
      check(support || (student && mine(t)));
      valid(t.status !== "Closed", "Ticket closed");
      const message = str(b.text || "", 4000, true),
        internal = !!b.internal;
      if (support) {
        if (b.agent)
          valid(
            d.users.some(
              (u) =>
                u.id === b.agent && u.role === "Support Agent" && !u.blocked,
            ),
          );
        if (b.agent !== undefined) t.agent = b.agent || "";
        if (b.priority)
          t.priority = pick(b.priority, ["Low", "Normal", "High"]);
        if (b.status && b.status !== t.status) {
          pick(b.status, states.slice(0, 4));
          if (["Waiting for student", "Resolved"].includes(b.status))
            valid(message && !internal, "Include a public reply or resolution");
          t.status = b.status;
        }
        if (t.agent && t.status === "Open") t.status = "In progress";
      } else {
        check(!internal && !b.agent && !b.priority);
        if (t.status === "Resolved") {
          valid(
            b.status === "Closed" || message,
            "Explain why the issue should reopen",
          );
          t.status = b.status === "Closed" ? "Closed" : "Open";
        } else {
          valid(message);
          if (t.status === "Waiting for student") t.status = "In progress";
        }
      }
      if (message)
        t.messages.push({ date: now(), text: message, user: me.id, internal });
      const user = student ? t.agent : t.user;
      if (user && !internal && message && (support || d.settings.alerts))
        d.alerts.unshift({
          id: id(),
          user,
          ticket: t.id,
          text: "Reply on #" + t.number + " · " + t.subject,
          date: now(),
        });
      break;
    }
    case "seen":
      d.alerts
        .filter((x) => mine(x) && (!b.id || x.id === b.id))
        .forEach((x) => (x.read = true));
      break;
    default:
      check(false, "Unknown action", 404);
  }
  finish();
});
if (serveApps) {
  app.use("/admin", express.static(resolve("admin/dist")));
  app.use(express.static(resolve("public-site/dist")));
}
app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : "Request failed" });
});
app.listen(+env.PORT || 5000, env.HOST || "127.0.0.1", () =>
  console.log("EdTech API ready"),
);
