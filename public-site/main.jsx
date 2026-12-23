import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Lock,
  Star,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import {
  App,
  Logo,
  Theme,
  Avatar,
  Btn,
  Notifications,
  useApp,
  go,
  Head,
  Tag,
  Art,
  fmt,
  find,
  nameOf,
  Form,
  Field,
  Filter,
  Empty,
  SearchBox,
} from "../shared/ui";
import { Tickets } from "../shared/support";
import { norm, percent } from "../shared/rules";
function Rating({ id }) {
  const { d } = useApp();
  const rs = d.reviews.filter((r) => r.course === id && !r.hidden);
  return (
    <span className="rating">
      <Star size={14} />
      {rs.length
        ? (rs.reduce((a, r) => a + r.score, 0) / rs.length).toFixed(1) +
          " (" +
          rs.length +
          ")"
        : "No ratings yet"}
    </span>
  );
}
function FAQList({ scope, cid = "", mid = "" }) {
  const { d, login } = useApp(),
    [q, Q] = useState("");
  const faqs = d.faqs
    .filter((x) => x.scope === scope && x.course === cid && x.module === mid)
    .sort((a, b) => a.order - b.order);
  if (!faqs.length && scope !== "General") return null;
  const list = faqs.filter((x) => norm(x.q + x.a).includes(norm(q)));
  return (
    <section className="panel pad stack">
      <h2>
        {scope === "General" ? "Frequently asked questions" : scope + " FAQs"}
      </h2>
      <SearchBox value={q} set={Q} placeholder="Search questions" />
      {list.map((f) => (
        <details key={f.id}>
          <summary>{f.q}</summary>
          <p className="pre">{f.a}</p>
        </details>
      ))}
      {!list.length && (
        <>
          <p>No matching questions</p>
          <Btn
            onClick={() => {
              const to = "tickets/new/" + cid + "/" + mid;
              if (d.me) go(to);
              else {
                sessionStorage.next = to;
                go("login");
              }
            }}
          >
            Create ticket
          </Btn>
        </>
      )}
    </section>
  );
}
function Catalogue({ mine }) {
  const { d } = useApp(),
    [q, Q] = useState(""),
    [cat, C] = useState("");
  const list = d.courses.filter(
    (c) =>
      (mine ? d.enrolments.some((e) => e.course === c.id) : c.listed) &&
      (!cat || cat === c.live.category) &&
      norm(c.live.title).includes(norm(q)),
  );
  return (
    <>
      {mine ? (
        <Head title="My courses" />
      ) : (
        <div className="catalogTitle">
          <div className="eyebrow">Course library</div>
          <h1>
            What will you <i>learn?</i>
          </h1>
        </div>
      )}
      <div className="tools">
        <SearchBox placeholder="Search courses" value={q} set={Q} />
        <Filter
          label="All categories"
          value={cat}
          set={C}
          options={d.categories.map((x) => [x.id, x.name])}
        />
        <span>{list.length} courses</span>
      </div>
      <div className="catalog">
        {list.map((c) => {
          const e = d.enrolments.find((x) => x.course === c.id);
          return (
            <a key={c.id} className="panel card" href={"#course/" + c.id}>
              <Art index={c.art} cover={c.live.cover} />
              <div className="pad stack">
                <div className="between">
                  <small>{nameOf(d.categories, c.live.category)}</small>
                  <Rating id={c.id} />
                </div>
                <h2>{c.live.title}</h2>
                <p>{c.live.summary}</p>
                {e && (
                  <>
                    <progress value={e.done.length} max="5" />
                    <strong>
                      {e.finished ? "Completed" : percent(e) + "% complete"}
                    </strong>
                  </>
                )}
                <div className="between">
                  <span>{c.live.level} · 5 modules</span>
                  <ArrowUpRight size={18} />
                </div>
              </div>
            </a>
          );
        })}
      </div>
      {!list.length && (
        <Empty text="No courses found">
          <Btn
            onClick={() => {
              Q("");
              C("");
            }}
          >
            Clear filters
          </Btn>{" "}
          <a href="#courses">Browse courses</a>
        </Empty>
      )}
    </>
  );
}
function Reviews({ c, can }) {
  const { d, act } = useApp(),
    mine = d.reviews.find((r) => r.course === c.id && r.user === d.me?.id);
  return (
    <>
      <section className="panel pad stack">
        <div className="between">
          <h2>Student reviews</h2>
          <Rating id={c.id} />
        </div>
        {d.reviews
          .filter((r) => r.course === c.id && !r.hidden)
          .map((r) => (
            <div key={r.id}>
              <strong>
                {nameOf(d.users, r.user)} · {r.score}/5
              </strong>
              <p>{r.comment}</p>
            </div>
          ))}
      </section>
      {can && (
        <div className="grid2">
          <Form
            key={mine?.id || "new"}
            className="panel pad stack"
            on={(v) => act("rating", { ...v, course: c.id }, "Rating saved")}
          >
            <h2>Public review</h2>
            <Field
              label="Rating"
              options={[1, 2, 3, 4, 5].map((n) => [n, n + " / 5"])}
              name="score"
              defaultValue={mine?.score}
            />
            <Field
              label="Review (optional)"
              area
              required={false}
              name="comment"
              defaultValue={mine?.comment}
            />
            {mine?.hidden && <p>This review is hidden.</p>}
            <div className="row">
              <Btn type="submit">{mine ? "Update" : "Post review"}</Btn>
              {mine && (
                <Btn
                  kind="light"
                  onClick={() =>
                    act(
                      "rating",
                      { course: c.id, remove: true },
                      "Rating removed",
                    )
                  }
                >
                  Remove
                </Btn>
              )}
            </div>
          </Form>
          <Form
            key={d.feedback.length}
            className="panel pad stack"
            on={(v) =>
              act(
                "feedback",
                { ...v, course: c.id },
                "Private feedback received",
              )
            }
          >
            <h2>Private feedback</h2>
            <Field
              name="topic"
              label="Topic"
              options={["Content", "Teaching", "Technical", "Other"]}
            />
            <Field label="Suggestion" area name="text" />
            <Btn type="submit">Send privately</Btn>
            {d.feedback
              .filter((x) => x.course === c.id)
              .map((x) => (
                <small key={x.id}>
                  {x.status} · {x.text}
                </small>
              ))}
          </Form>
        </div>
      )}
    </>
  );
}
function Course() {
  const { d, path, keyId, arg, act, login, file } = useApp(),
    [retry, R] = useState(0),
    [busy, B] = useState(false);
  const c = find(d.courses, keyId),
    e = d.enrolments.find((x) => x.course === keyId);
  const v = c?.live,
    m = find(v?.modules || [], arg);
  if (!v || (path === "learn" && (!e || !m)))
    return (
      <Empty text="Course unavailable">
        <a href="#courses">Back to catalogue</a>
      </Empty>
    );
  const next = v.modules.find((x) => !e?.done.includes(x.id)) || v.modules[0],
    link = (x) => "learn/" + c.id + "/" + x.id;
  const outline = (
    <section className="panel pad stack">
      <div className="between">
        <h2>Course outline</h2>
        {e && <Tag>{e.finished ? "Completed" : percent(e) + "%"}</Tag>}
      </div>
      {e && <progress value={e.done.length} max="5" />}
      {v.modules.map((x, i) => (
        <button
          key={x.id}
          className={"lesson " + (x === m ? "chosen" : "")}
          disabled={!e}
          onClick={() => go(link(x))}
        >
          <small>0{i + 1}</small>
          {x.title}
          {!e ? (
            <Lock size={15} />
          ) : e.done.includes(x.id) ? (
            <CheckCircle size={17} />
          ) : (
            <ArrowRight size={17} />
          )}
        </button>
      ))}
    </section>
  );
  if (m)
    return (
      <>
        <a href={"#course/" + keyId}>Back to course</a>
        <div className="learn">
          <div className="stack">
            <article className="panel pad stack">
              <div className="eyebrow">
                {v.title} / Module {m.position}
              </div>
              <h1>{m.title}</h1>
              {m.type === "Text" ? (
                <p className="pre">{m.body}</p>
              ) : (
                <Resource
                  key={m.id + retry}
                  m={m}
                  url={m.type === "PDF" ? file(m.body) : m.body}
                  retry={() => R(retry + 1)}
                />
              )}
              <div className="between">
                {c.archived ? (
                  <Tag>Read only</Tag>
                ) : e.done.includes(m.id) ? (
                  <Btn
                    onClick={() =>
                      go(e.finished ? "course/" + keyId : link(next))
                    }
                  >
                    {e.finished ? "Course completed" : "Continue"}
                  </Btn>
                ) : (
                  <Btn
                    onClick={() =>
                      act(
                        "complete",
                        { course: c.id, module: m.id },
                        "Progress saved",
                      )
                    }
                  >
                    Mark complete
                  </Btn>
                )}
                <a href={"#tickets/new/" + keyId + "/" + m.id}>Report issue</a>
              </div>
            </article>
            <FAQList scope="Module" cid={keyId} mid={m.id} />
          </div>
          {outline}
        </div>
      </>
    );
  return (
    <>
      <a href="#courses">All courses</a>
      <section className="grid2 courseHero">
        <Art index={c.art} cover={v.cover} />
        <div className="stack">
          <div className="eyebrow">{v.level} / Five modules</div>
          <h1>{v.title}</h1>
          <p>{v.summary}</p>
          <strong>By {nameOf(d.users, v.instructor)}</strong>
          <div>
            {e ? (
              <Btn onClick={() => go(link(next))}>
                {e.finished ? "Revisit course" : "Continue"}{" "}
                <ArrowRight size={17} />
              </Btn>
            ) : (
              <Btn
                disabled={busy}
                onClick={async () => {
                  if (!d.me) return login();
                  B(true);
                  try {
                    await act("enrol", { course: c.id }, "Enrolment confirmed");
                  } finally {
                    B(false);
                  }
                }}
              >
                {d.me ? "Enrol" : "Sign in to enrol"}
              </Btn>
            )}
          </div>
        </div>
      </section>
      {outline}
      <FAQList scope="Course" cid={c.id} />
      <Reviews c={c} can={e && !c.archived} />
    </>
  );
}
function Resource({ m, url, retry }) {
  const [bad, B] = useState(false),
    [ready, setReady] = useState(m.type !== "PDF");
  useEffect(() => {
    if (m.type === "PDF") {
      const ctrl = new AbortController();
      fetch(url, {
        method: "HEAD",
        credentials: "include",
        signal: ctrl.signal,
      })
        .then((r) => {
          if (r.ok) setReady(true);
          else B(true);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) B(true);
        });
      return () => ctrl.abort();
    }
  }, [url, m.type]);
  return (
    <>
      {bad ? (
        <p>Unable to load this resource. Retry or open the original link.</p>
      ) : !ready ? (
        <p>Checking document…</p>
      ) : m.type === "Video" ? (
        <video controls src={url} onError={() => B(true)} />
      ) : (
        <iframe src={url} title={m.title} onError={() => B(true)} />
      )}
      <div className="row">
        <a href={url} target="_blank" rel="noreferrer">
          Open {m.type} in a new tab
        </a>
        <Btn kind="light" onClick={retry}>
          Retry
        </Btn>
      </div>
    </>
  );
}
function Public() {
  const { d, path, keyId, arg, login, logout } = useApp(),
    [open, O] = useState(false);
  const links = [
    ["courses", "Courses"],
    ["mine", "My courses"],
    ["help", "Help"],
    ["tickets", "My tickets"],
  ];
  const secured = ["tickets", "mine", "learn"].includes(path) && !d.me;
  return (
    <div className="public">
      <header>
        <Logo />
        <nav className={open ? "shown" : ""}>
          {links.map(([k, n]) => (
            <a
              key={k}
              className={(path || "courses") === k ? "active" : ""}
              onClick={() => O(false)}
              href={"#" + k}
            >
              {n}
            </a>
          ))}
        </nav>
        <div className="row">
          <Theme />
          {d.me ? (
            <>
              <Notifications />
              <span className="desk">{d.me.name}</span>
              <Btn
                kind="icon"
                title="Sign out"
                icon={LogOut}
                onClick={logout}
              />
            </>
          ) : (
            <Btn onClick={login}>Sign in</Btn>
          )}
          <Btn
            title="Menu"
            kind="icon mobile"
            icon={open ? X : Menu}
            onClick={() => O(!open)}
          />
        </div>
      </header>
      <main key={path + "-" + d.me?.id + "-" + keyId + "-" + arg}>
        {secured ? (
          <Empty text="Sign in to continue">
            <Btn onClick={login}>Sign in</Btn>
          </Empty>
        ) : path === "help" ? (
          <>
            <Head title="Help centre" sub={d.settings.email}>
              <Btn onClick={() => go("tickets/new")}>Create ticket</Btn>
            </Head>
            <FAQList scope="General" />
          </>
        ) : path === "tickets" ? (
          <Tickets />
        ) : ["course", "learn"].includes(path) ? (
          <Course />
        ) : (
          <Catalogue mine={path === "mine"} />
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <App staff={false} Page={Public} />,
);
