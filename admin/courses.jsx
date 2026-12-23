import React, { useState } from "react";
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Eye,
  ArrowLeft,
  ChevronRight,
  CheckCircle,
  Trash2,
} from "lucide-react";
import {
  Btn,
  Field,
  Form,
  Modal,
  Head,
  Table,
  Filter,
  SearchBox,
  Tag,
  go,
  useApp,
  find,
  fmt,
  nameOf,
  opts,
  Art,
  UploadField,
  Empty,
} from "../shared/ui";
import {
  levels,
  norm,
  complete,
  percent,
  types,
  scopes,
} from "../shared/rules";
const state = (c) =>
  c.archived ? "Archived" : c.live && !c.unlisted ? "Published" : "Draft";
export function Courses() {
  const { d, keyId, arg, act } = useApp(),
    admin = d.me.role !== "Instructor";
  const [q, Q] = useState(""),
    [cat, C] = useState(""),
    [teacher, T] = useState(""),
    [status, S] = useState(keyId === "Published" ? keyId : "");
  if (keyId === "detail") {
    const c = find(d.courses, arg);
    if (!c) return <Empty text="Course unavailable" />;
    return (
      <>
        <a href="#courses">Back to courses</a>
        <Head title={c.draft.title} sub="Student progress">
          <Btn onClick={() => go("editor/" + arg)}>Open editor</Btn>
        </Head>
        <Table
          cols={["Student", "Enrolled", "Progress", "Completed"]}
          rows={d.enrolments
            .filter((e) => e.course === arg)
            .map((e) => [
              nameOf(d.users, e.user),
              fmt(e.date),
              percent(e) + "%",
              fmt(e.finished),
            ])}
        />
      </>
    );
  }
  const list = d.courses.filter(
    (c) =>
      norm(c.draft.title).includes(norm(q)) &&
      (!cat || cat === c.draft.category) &&
      (!teacher || teacher === c.draft.instructor) &&
      (!status || status === state(c)),
  );
  return (
    <>
      <Head
        title={admin ? "Courses" : "My courses"}
        sub="Manage course content and follow student progress."
      >
        <Btn icon={Plus} onClick={() => go("editor")}>
          New course
        </Btn>
      </Head>
      <div className="tools">
        <SearchBox value={q} set={Q} placeholder="Search courses" />
        <Filter
          label="All categories"
          options={opts(d.categories)}
          value={cat}
          set={C}
        />
        {admin && (
          <Filter
            label="All instructors"
            options={opts(d.users.filter((u) => u.role === "Instructor"))}
            value={teacher}
            set={T}
          />
        )}
        <Filter
          label="All statuses"
          options={["Draft", "Published", "Archived"]}
          value={status}
          set={S}
        />
      </div>
      <Table
        clear={() => {
          Q("");
          S("");
          T("");
          C("");
        }}
        cols={["Course", "Instructor", "Ready", "Status", "Actions"]}
        rows={list.map((c) => [
          <a className="row nowrap" href={"#editor/" + c.id}>
            <Art index={c.art} cover={c.draft.cover} />
            <div>
              <strong>{c.draft.title}</strong>
              <small>{nameOf(d.categories, c.draft.category)}</small>
            </div>
          </a>,
          nameOf(d.users, c.draft.instructor),
          c.draft.modules.filter(complete).length + "/5",
          <Tag>{state(c)}</Tag>,
          <div className="row">
            <a href={"#editor/" + c.id}>Edit</a>
            <a href={"#courses/detail/" + c.id}>Progress</a>
            {admin && (
              <Btn
                kind="light small"
                onClick={() => {
                  const mode = c.archived
                    ? "restore"
                    : c.live
                      ? "archive"
                      : "delete";
                  if (
                    confirm("Confirm " + mode + " for " + c.draft.title + "?")
                  )
                    act("lifecycle", { id: c.id, mode }, "Course updated");
                }}
              >
                {c.archived ? "Restore" : c.live ? "Archive" : "Delete"}
              </Btn>
            )}
          </div>,
        ])}
      />
    </>
  );
}
function ModuleEditor({ m, i, patch, move }) {
  return (
    <details className="panel pad module" open={i === 0}>
      <summary>
        {i + 1}. {m.title || "Untitled module"}
        <Tag>{complete(m) ? "Ready" : "Incomplete"}</Tag>
      </summary>
      <div className="stack">
        <div className="row">
          <Btn
            kind="light"
            icon={ArrowUp}
            disabled={!i}
            onClick={() => move(i - 1)}
          >
            Move up
          </Btn>
          <Btn
            kind="light"
            icon={ArrowDown}
            disabled={i === 4}
            onClick={() => move(i + 1)}
          >
            Move down
          </Btn>
        </div>
        <Field
          label="Module title"
          value={m.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
        <Field
          label="Content type"
          options={types}
          value={m.type}
          onChange={(e) => patch({ type: e.target.value || "Text", body: "" })}
        />
        {m.type === "PDF" ? (
          <UploadField
            kind="PDF"
            value={m.body}
            set={(body) => patch({ body })}
          />
        ) : (
          <Field
            label={m.type === "Text" ? "Lesson text" : "Video URL"}
            area={m.type === "Text"}
            value={m.body}
            onChange={(e) => patch({ body: e.target.value })}
          />
        )}
      </div>
    </details>
  );
}
export function Editor() {
  const { d, keyId, act, file } = useApp(),
    c = find(d.courses, keyId),
    teacher = d.me.role === "Instructor";
  const [v, V] = useState(
      c?.draft || {
        title: "",
        category: "",
        summary: "",
        level: "",
        instructor: teacher ? d.me.id : "",
        cover: "",
      },
    ),
    [step, P] = useState(0),
    [busy, B] = useState(false);
  if (keyId && !c) return <Empty text="Course unavailable" />;
  const prop = (k) => ({
    value: v[k],
    onChange: (e) => V({ ...v, [k]: e.target.value }),
  });
  async function save(publish = false) {
    B(true);
    try {
      const r = await act(
        "course",
        { id: c?.id, draft: v, publish },
        publish ? "Course published" : "Draft saved",
      );
      if (!c) go("editor/" + r.id);
      if (publish) go("courses");
    } finally {
      B(false);
    }
  }
  const modules = v.modules || [];
  return (
    <>
      <a href="#courses">Back to courses</a>
      <Head
        title={c ? "Edit course" : "New course"}
        sub={
          c
            ? modules.filter(complete).length + " of 5 modules ready"
            : "Save the course details to create five module slots."
        }
      >
        <Btn disabled={busy} kind={c ? "light" : ""} onClick={() => save()}>
          Save draft
        </Btn>
        {c && !teacher && !c.archived && (
          <Btn disabled={busy} onClick={() => save(true)}>
            {state(c) === "Published" ? "Publish changes" : "Publish"}
          </Btn>
        )}
      </Head>
      <div className="row">
        {["Details", "Modules", "Preview"].map((k, i) => (
          <Btn
            key={k}
            kind={i === step ? "" : "light"}
            disabled={!!i && !c}
            onClick={() => P(i)}
          >
            {i + 1}. {k}
          </Btn>
        ))}
      </div>
      {!step ? (
        <section className="stack panel pad">
          <div className="grid2">
            <Field label="Course title" {...prop("title")} />
            <Field
              label="Category"
              options={opts(
                d.categories.filter((x) => x.active || x.id === v.category),
              )}
              {...prop("category")}
            />
            <Field
              label="Instructor"
              disabled={teacher}
              options={opts(
                d.users.filter((x) => x.role === "Instructor" && !x.blocked),
              )}
              {...prop("instructor")}
            />
            <Field label="Difficulty" options={levels} {...prop("level")} />
          </div>
          <Field area label="Course summary" {...prop("summary")} />
          <strong>Cover image (optional)</strong>
          <UploadField
            kind="cover"
            value={v.cover}
            set={(cover) => V({ ...v, cover })}
          />
          {c && (
            <Btn kind="light" onClick={() => P(1)}>
              Edit modules
            </Btn>
          )}
        </section>
      ) : step === 1 ? (
        <>
          {modules.map((m, i) => (
            <ModuleEditor
              key={m.id}
              m={m}
              i={i}
              patch={(p) =>
                V((old) => ({
                  ...old,
                  modules: old.modules.map((x) =>
                    x.id === m.id ? { ...x, ...p } : x,
                  ),
                }))
              }
              move={(j) => {
                const a = [...modules];
                [a[i], a[j]] = [a[j], a[i]];
                V({
                  ...v,
                  modules: a.map((m, i) => ({ ...m, position: i + 1 })),
                });
              }}
            />
          ))}
          <Btn icon={Eye} onClick={() => P(2)}>
            Preview course
          </Btn>
        </>
      ) : (
        <section className="panel pad stack">
          <div className="grid2">
            <Art cover={v.cover} index={c.art} />
            <div>
              <h1>{v.title}</h1>
              <p>{v.summary}</p>
              {nameOf(d.users, v.instructor)} · {v.level}
            </div>
          </div>
          {modules.map((m) => (
            <details key={m.id}>
              <summary>
                {m.position}. {m.title} {!complete(m) && " — Incomplete"}
              </summary>
              {m.type === "Text" ? (
                <p className="pre">{m.body}</p>
              ) : m.body &&
                (m.type === "PDF" || /^https?:\/\//i.test(m.body)) ? (
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={m.type === "PDF" ? file(m.body) : m.body}
                >
                  Open {m.type}
                </a>
              ) : (
                "Resource missing"
              )}
            </details>
          ))}
        </section>
      )}
      {c?.live && (
        <details className="panel pad">
          <summary>Publication history</summary>
          {[c.published, ...c.history].map((t) => (
            <p key={t}>{new Date(t).toLocaleString()}</p>
          ))}
        </details>
      )}
    </>
  );
}
export function FAQs() {
  const { d, act } = useApp(),
    [f, F] = useState(null),
    [scope, S] = useState(""),
    [q, Q] = useState(""),
    [preview, P] = useState(false);
  const edit = (x) => {
    F(x);
    P(false);
  };
  const field = (k) => ({
    value: f[k],
    onChange: (e) => F({ ...f, [k]: e.target.value }),
  });
  return (
    <>
      <Head title="FAQs" sub="Answers for Help, course pages and lessons.">
        <Btn
          icon={Plus}
          onClick={() =>
            edit({
              scope: "General",
              q: "",
              a: "",
              order: 1,
              course: "",
              module: "",
              visible: false,
            })
          }
        >
          Add FAQ
        </Btn>
      </Head>
      <div className="tools">
        <SearchBox value={q} set={Q} />
        <Filter options={scopes} label="All types" value={scope} set={S} />
      </div>
      <Table
        cols={["Question", "Type", "Placement", "Order", "Status", "Actions"]}
        rows={d.faqs
          .filter(
            (x) =>
              (!scope || scope === x.scope) &&
              norm(x.q + x.a).includes(norm(q)),
          )
          .sort((a, b) => a.order - b.order)
          .map((x) => {
            const c = find(d.courses, x.course)?.draft;
            return [
              x.q,
              x.scope,
              c
                ? c.title +
                  (x.module ? " / " + find(c.modules, x.module)?.title : "")
                : "Help",
              x.order,
              <Tag>{x.visible ? "Published" : "Hidden"}</Tag>,
              <div className="row">
                <Btn kind="light" onClick={() => edit(x)}>
                  Edit
                </Btn>
                <Btn
                  kind="light"
                  onClick={() =>
                    act(
                      "faq",
                      { ...x, visible: !x.visible },
                      "Visibility saved",
                    )
                  }
                >
                  {x.visible ? "Hide" : "Publish"}
                </Btn>
              </div>,
            ];
          })}
      />
      {f && (
        <Modal
          title={preview ? "Preview" : "FAQ details"}
          close={() => F(null)}
        >
          {preview ? (
            <>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
              <Btn onClick={() => P(false)}>Back</Btn>
            </>
          ) : (
            <Form
              on={async () => {
                await act("faq", f, "FAQ saved");
                F(null);
              }}
            >
              <Field
                label="Type"
                options={scopes}
                value={f.scope}
                onChange={(e) =>
                  F({ ...f, scope: e.target.value, course: "", module: "" })
                }
              />
              {f.scope !== "General" && (
                <Field
                  label="Course"
                  options={d.courses.map((c) => [c.id, c.draft.title])}
                  value={f.course}
                  onChange={(e) =>
                    F({ ...f, course: e.target.value, module: "" })
                  }
                />
              )}
              {f.scope === "Module" && (
                <Field
                  label="Module"
                  options={(find(d.courses, f.course)?.draft.modules || []).map(
                    (m) => [m.id, m.position + ". " + m.title],
                  )}
                  {...field("module")}
                />
              )}
              <Field label="Question" {...field("q")} />
              <Field area label="Answer" {...field("a")} />
              <Field type="number" label="Order" min="0" {...field("order")} />
              <label>
                <input
                  type="checkbox"
                  checked={f.visible}
                  onChange={(e) => F({ ...f, visible: e.target.checked })}
                />{" "}
                Published
              </label>
              <div className="row">
                <Btn kind="light" onClick={() => P(true)}>
                  Preview
                </Btn>
                <Btn type="submit">Save FAQ</Btn>
              </div>
            </Form>
          )}
        </Modal>
      )}
    </>
  );
}
