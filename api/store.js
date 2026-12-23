import { DatabaseSync } from "node:sqlite";
import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { roles } from "../shared/rules.js";
export const id = randomUUID,
  now = () => new Date().toISOString(),
  token = () => randomBytes(32).toString("hex"),
  digest = (s) => createHash("sha256").update(s).digest("hex");
export function hash(s, salt = token()) {
  return salt + ":" + scryptSync(s, salt, 64).toString("hex");
}
export function matches(s, h) {
  return timingSafeEqual(Buffer.from(hash(s, h.split(":")[0])), Buffer.from(h));
}
export const root = process.env.DATA_DIR || "./data";
mkdirSync(root, { recursive: true, mode: 0o700 });
export const db = new DatabaseSync(root + "/EdTech.sqlite");
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS academy (k INTEGER PRIMARY KEY, body TEXT); CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY,owner TEXT,mime TEXT,body BLOB)",
);
export function save(d) {
  db.prepare("INSERT OR REPLACE INTO academy VALUES(1,?)").run(
    JSON.stringify(d),
  );
}
export function read() {
  return JSON.parse(
    db.prepare("SELECT body FROM academy WHERE k=1").get().body,
  );
}
export const demo =
  process.env.DEMO !== "false" && process.env.NODE_ENV !== "production";
const ago = (n) => new Date(Date.now() - n * 86400000).toISOString();
export function modules() {
  return Array.from({ length: 5 }, (_, i) => ({
    id: id(),
    position: i + 1,
    title: "",
    type: "Text",
    body: "",
  }));
}
if (!db.prepare("SELECT k FROM academy").get()) {
  const pw = demo ? "Studio!2026" : process.env.ADMIN_PASSWORD;
  if (!pw || (pw.length < 12 && !demo) || (!demo && !process.env.ADMIN_EMAIL))
    throw Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)");
  const pass = hash(pw);
  const d = {
    demo,
    settings: { name: "EdTech", email: "help@edtech.test", alerts: true },
    users: [],
    sessions: [],
    links: [],
    categories: [],
    courses: [],
    enrolments: [],
    reviews: [],
    feedback: [],
    faqs: [],
    tickets: [],
    alerts: [],
    log: [],
  };
  d.users.push({
    id: id(),
    name: demo ? "Hrithik VV" : "Site owner",
    email: demo ? "owner@edtech.test" : process.env.ADMIN_EMAIL.toLowerCase(),
    role: roles[0],
    pass,
  });
  if (demo) {
    const names = [
      "Mira Raj",
      "Arun Das",
      "Riya Sen",
      "Joel Roy",
      "Anu K",
      "Isha Rao",
      "Leo Paul",
      "Nila Joseph",
      "Rohan Nair",
      "Sana P",
      "Kiran M",
      "Sofia Lee",
      "Rahul V",
      "Dev Shah",
      "Asha Mathew",
      "Neel C",
      "Maya P",
      "Ravi Das",
      "Lina Roy",
      "Ashok K",
      "Amal Jose",
      "Zoya K",
      "Saira N",
      "Noah D",
      "Rhea J",
      "Kai P",
      "Paul D",
    ];
    names.forEach((name, i) =>
      d.users.push({
        id: id(),
        name,
        role: roles[[1, 2, 2, 3][i] ?? 4],
        email:
          (["admin", "instructor", "faculty", "support", "student", "learner"][
            i
          ] || "student" + i) + "@edtech.test",
        pass,
      }),
    );
    d.categories = ["Web Development", "Design", "Data Analysis"].map(
      (name) => ({ id: id(), name, active: true }),
    );
    const examples = [
      [
        "HTML Basics",
        0,
        "Build your first accessible web page, from document structure to a working form.",
        [
          "Page structure",
          "Headings and paragraphs",
          "Links and images",
          "Forms and labels",
          "Build a profile page",
        ],
        [
          "Start with a doctype, html, head and body. Place visible content in the body.",
          "Use one h1 for the page title and h2 for sections. Put each idea in a p element.",
          "Use a descriptive anchor label and meaningful alt text for each informative image.",
          "Match the label’s for attribute to the input id. Test by clicking the label.",
          "Combine a heading, portrait and short bio. Add a labelled contact form.",
        ],
      ],
      [
        "UI Fundamentals",
        1,
        "Learn to arrange type, space and colour into a clear, usable interface.",
        [
          "Visual hierarchy",
          "Spacing",
          "Typography",
          "Colour contrast",
          "Design a login form",
        ],
        [
          "Pick one primary action. Make it stand out through size, position and contrast.",
          "Use multiples of four pixels. Keep related items closer together than unrelated groups.",
          "Choose a legible text size. Give paragraphs enough line height to separate lines.",
          "Check the interface in greyscale. Add text labels to every status.",
          "Sketch a form with email and password labels. Include an error and a recovery path.",
        ],
      ],
      [
        "Excel Basics",
        2,
        "Turn a simple sales table into a report you can share with your team.",
        [
          "Enter data",
          "Sort and filter",
          "Write formulas",
          "Create charts",
          "Build a sales report",
        ],
        [
          "Enter one transaction per row with Date, Product and Amount as column headers.",
          "Select the whole table. Filter the Product column and sort Amount from high to low.",
          "Use =SUM(C2:C9) to total the first eight amounts. Edit one and check the result.",
          "Select product names and totals. Insert a bar chart and label the value axis.",
          "Summarise totals by product. Check that the sum matches the source table.",
        ],
      ],
      [
        "CSS Basics",
        0,
        "Style a responsive profile page with selectors, spacing and flexible layouts.",
        [
          "Selectors",
          "Colours and fonts",
          "Box model",
          "Flexbox",
          "Style a profile page",
        ],
        [
          "Target a class with a dot. Give two elements the same class and change their style together.",
          "Declare a font family on the body. Add a fallback and test text against its background.",
          "Inspect the content, padding, border and margin of a card in developer tools.",
          "Set display to flex and use gap between items. Enable wrapping for small screens.",
          "Add a centred container and flexible row. Verify the design at phone width.",
        ],
      ],
    ];
    const students = d.users.slice(5);
    examples.forEach(([title, cat, summary, titles, bodies], i) => {
      const live = {
        title,
        category: d.categories[cat].id,
        instructor: d.users[2 + (i % 2)].id,
        summary,
        level: "Beginner",
        cover: "",
        modules: modules().map((m, j) => ({
          ...m,
          title: titles[j],
          body: bodies[j],
        })),
      };
      const c = {
        id: id(),
        draft: live,
        art: i,
        live,
        history: [],
        published: ago(36 - i),
        updated: ago(i + 1),
      };
      d.courses.push(c);
      students.slice(2, 22 - i * 4).forEach((u, j) => {
        const date = ago((j * 5 + i * 3) % 29),
          done = live.modules.slice(0, (i + j) % 6).map((m) => m.id);
        d.enrolments.push({
          user: u.id,
          course: c.id,
          date,
          done,
          finished: done.length === 5 ? date : null,
        });
        if (j % 3 === 0)
          d.reviews.push({
            id: id(),
            user: u.id,
            course: c.id,
            date,
            score: j % 2 ? 5 : 4,
            comment:
              j === 0
                ? "The short exercises made it easy to practise each lesson."
                : "",
          });
      });
    });
    const c = d.courses[0];
    d.faqs = [
      [
        "General",
        "How do I reset my password?",
        "Choose Forgot password on the sign-in page. Use the single-use link sent to your email.",
      ],
      [
        "Course",
        "Do I need coding experience?",
        "No. A text editor and a browser are enough.",
      ],
      [
        "Module",
        "Where does the page title go?",
        "Put the title element inside the head.",
      ],
    ].map(([scope, q, a], i) => ({
      id: id(),
      scope,
      q,
      a,
      order: 1,
      visible: true,
      course: i ? c.id : "",
      module: i === 2 ? c.live.modules[0].id : "",
    }));
    d.tickets = [
      "Opening a lesson on mobile",
      "Question about the CSS exercise",
      "Updating my display name",
    ].map((subject, i) => ({
      id: id(),
      number: i + 1,
      subject,
      user: students[i + 2].id,
      topic: i === 2 ? "Account" : "Course",
      status: i ? "Open" : "In progress",
      priority: i ? "Normal" : "High",
      agent: i ? "" : d.users[4].id,
      date: ago(i + 1),
      messages: [
        {
          user: students[i + 2].id,
          date: ago(i + 1),
          text: [
            "The lesson will not load on my phone. Can you help?",
            "Where can I practise the profile page exercise?",
            "Could you help me update my name?",
          ][i],
        },
      ],
    }));
  }
  save(d);
}
if (read().demo && !demo) throw Error("Use a fresh DATA_DIR outside demo mode");
