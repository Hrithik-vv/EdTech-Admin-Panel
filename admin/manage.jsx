import React, { useState } from "react";
import { Plus, Download, Edit3, Trash2, ShieldCheck } from "lucide-react";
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
  Avatar,
  UploadField,
} from "../shared/ui";
import { roles, norm, groupReport } from "../shared/rules";
export function UsersPage() {
  const { d, act, path, keyId } = useApp(),
    owner = d.me.role === roles[0],
    staff = path === "roles";
  const [q, Q] = useState(""),
    [role, R] = useState(keyId === "students" ? "Student" : ""),
    [status, S] = useState(""),
    [edit, E] = useState(null);
  const list = d.users.filter(
    (u) =>
      (!staff || u.role !== "Student") &&
      norm(u.name + " " + u.email).includes(norm(q)) &&
      (!role || u.role === role) &&
      (!status || status === (u.blocked ? "Blocked" : "Active")),
  );
  return (
    <>
      <Head
        title={staff ? "Staff roles" : "Users"}
        sub={
          staff
            ? "Assign staff access and review account status."
            : "Manage accounts and student access."
        }
      >
        <Btn
          icon={Plus}
          onClick={() => E({ role: staff ? "Instructor" : "Student" })}
        >
          {staff ? "New staff member" : "Add user"}
        </Btn>
      </Head>
      <div className="tools">
        <SearchBox value={q} set={Q} placeholder="Search name or email" />
        <Filter
          label="All roles"
          value={role}
          set={R}
          options={staff ? roles.slice(0, -1) : roles}
        />
        <Filter
          label="All statuses"
          value={status}
          set={S}
          options={["Active", "Blocked"]}
        />
      </div>
      <Table
        cols={["Name", "Email", "Role", "Status", "Actions"]}
        clear={() => {
          Q("");
          R("");
          S("");
        }}
        rows={list.map((u) => [
          <strong>{u.name}</strong>,
          u.email,
          u.role,
          <Tag>{u.blocked ? "Blocked" : "Active"}</Tag>,
          (owner || u.role === "Student") && (
            <Btn kind="light" onClick={() => E(u)}>
              Manage
            </Btn>
          ),
        ])}
      />
      {edit && (
        <Modal
          title={edit.id ? edit.name : "Create account"}
          close={() => E(null)}
        >
          <Form
            on={async (v) => {
              await act(
                "user",
                {
                  ...v,
                  id: edit.id,
                  role: v.role || "Student",
                  blocked: !!v.blocked,
                },
                edit.id
                  ? "Account updated"
                  : "Account created. Setup link queued.",
              );
              E(null);
            }}
          >
            {edit.id ? (
              <p>{edit.email}</p>
            ) : (
              <>
                <Field label="Full name" name="name" />
                <Field name="email" label="Email" type="email" />
              </>
            )}
            {owner && (
              <Field
                label="Role"
                name="role"
                options={roles}
                defaultValue={edit.role}
              />
            )}
            {edit.id && (
              <label>
                <input
                  name="blocked"
                  type="checkbox"
                  defaultChecked={edit.blocked}
                />{" "}
                Block account
              </label>
            )}
            <Btn type="submit">
              {edit.id ? "Save changes" : "Send setup link"}
            </Btn>
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Categories() {
  const { d, act } = useApp(),
    [x, X] = useState(null);
  const linked = (id) =>
    d.courses.filter((c) => c.draft.category === id || c.live?.category === id);
  return (
    <>
      <Head title="Categories" sub="Organise the public catalogue.">
        <Btn icon={Plus} onClick={() => X({ active: true })}>
          Add category
        </Btn>
      </Head>
      <Table
        cols={["Category", "Courses", "Visibility", "Actions"]}
        rows={d.categories.map((c) => [
          <>
            <strong>{c.name}</strong>
            <small>{c.description}</small>
          </>,
          linked(c.id).length,
          <Tag>{c.active ? "Active" : "Hidden"}</Tag>,
          <div className="row">
            <Btn kind="light" onClick={() => X(c)}>
              Edit
            </Btn>
            <Btn
              kind="light"
              onClick={() => {
                if (
                  confirm(
                    (c.active ? "Hide " : "Restore ") +
                      linked(c.id).length +
                      " linked courses?",
                  )
                )
                  act(
                    "category",
                    { ...c, active: !c.active },
                    "Category updated",
                  );
              }}
            >
              {c.active ? "Hide" : "Restore"}
            </Btn>
            <Btn
              kind="icon"
              title="Delete category"
              icon={Trash2}
              onClick={() => {
                const a = linked(c.id);
                if (a.length)
                  return alert(
                    "Reassign these courses first: " +
                      a.map((c) => c.draft.title).join(", "),
                  );
                if (confirm("Delete this category?"))
                  act("category", { id: c.id, remove: true }, "Deleted");
              }}
            />
          </div>,
        ])}
      />
      {x && (
        <Modal
          title={x.id ? "Edit category" : "Add category"}
          close={() => X(null)}
        >
          <Form
            on={async (v) => {
              if (
                x.active &&
                !v.active &&
                x.id &&
                !confirm("Hide " + linked(x.id).length + " linked courses?")
              )
                return;
              await act(
                "category",
                { ...v, id: x.id, active: !!v.active },
                "Category saved",
              );
              X(null);
            }}
          >
            <Field label="Category name" name="name" defaultValue={x.name} />
            <Field
              label="Description"
              required={false}
              area
              name="description"
              defaultValue={x.description}
            />
            <label>
              <input type="checkbox" name="active" defaultChecked={x.active} />{" "}
              Active
            </label>
            <Btn type="submit">Save category</Btn>
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Profile() {
  const { d, act } = useApp(),
    u = d.me,
    [photo, P] = useState(u.photo),
    [k, K] = useState(0);
  return (
    <>
      <Head title="My profile" />
      <div className="grid2">
        <Form
          key={k}
          className="panel pad stack"
          on={(v) => act("profile", { ...v, photo }, "Profile updated")}
        >
          <Avatar u={{ ...u, photo }} />
          <UploadField kind="photo" value={photo} set={P} />
          <Field label="Display name" name="name" defaultValue={u.name} />
          <p>
            {u.email} · {u.role} · Active
          </p>
          <div className="row">
            <Btn type="submit">Save changes</Btn>
            <Btn
              kind="light"
              onClick={() => {
                P(u.photo);
                K(k + 1);
              }}
            >
              Cancel
            </Btn>
          </div>
        </Form>
        <Form
          className="panel pad stack"
          on={async (v) => {
            await act("password", v, "Password changed. Sign in again.");
            go("login");
          }}
        >
          <h2>Change password</h2>
          {["current", "password", "confirm"].map((n, i) => (
            <Field
              key={n}
              type="password"
              name={n}
              label={
                [
                  "Current password",
                  "New password (10+ characters)",
                  "Confirm password",
                ][i]
              }
            />
          ))}
          <Btn type="submit">Update password</Btn>
        </Form>
      </div>
    </>
  );
}
export function SettingsPage() {
  const { d, act } = useApp(),
    [k, K] = useState(0);
  return (
    <>
      <Head title="Settings" />
      <Form
        key={k}
        className="panel stack pad narrow"
        on={(v) => {
          if (confirm("Save site preferences for both interfaces?"))
            return act(
              "settings",
              { ...v, alerts: !!v.alerts },
              "Settings saved",
            );
        }}
      >
        <Field label="Site name" name="name" defaultValue={d.settings.name} />
        <Field
          type="email"
          label="Support email"
          name="email"
          defaultValue={d.settings.email}
        />
        <label>
          <input
            type="checkbox"
            name="alerts"
            defaultChecked={d.settings.alerts}
          />{" "}
          Notify staff of student replies
        </label>
        <div className="row">
          <Btn type="submit">Save changes</Btn>
          <Btn kind="light" onClick={() => K(k + 1)}>
            Cancel
          </Btn>
        </div>
      </Form>
    </>
  );
}
export function Activity() {
  const { d } = useApp();
  return (
    <>
      <Head title="Activity log" />
      <Table
        cols={["Time", "User", "Event", "Record"]}
        rows={d.log.map((l) => [
          new Date(l.date).toLocaleString(),
          nameOf(d.users, l.user),
          l.what,
          l.target,
        ])}
      />
    </>
  );
}
export function Reports() {
  const { d } = useApp(),
    [kind, K] = useState("Enrolments"),
    [from, F] = useState(""),
    [to, T] = useState(""),
    [cat, C] = useState(""),
    [course, Q] = useState(""),
    [status, S] = useState("");
  const bad = from && to && from > to;
  const [cols, ...rows] = groupReport(d, kind, from, to, cat, course, status);
  function download() {
    const csv = [cols, ...rows]
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              (/^[=+@-]/.test(x) ? "'" : "") +
              String(x).replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = kind + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  return (
    <>
      <Head title="Reports" sub="Dates include the full day in UTC.">
        <Btn icon={Download} disabled={bad || !rows.length} onClick={download}>
          Export CSV
        </Btn>
      </Head>
      <div className="tools">
        {["Enrolments", "Completions", "Tickets", "Ratings"].map((k) => (
          <Btn key={k} kind={k === kind ? "" : "light"} onClick={() => K(k)}>
            {k}
          </Btn>
        ))}
      </div>
      <div className="tools">
        <Field
          required={false}
          label="From"
          type="date"
          value={from}
          onChange={(e) => F(e.target.value)}
        />
        <Field
          required={false}
          label="To"
          type="date"
          value={to}
          onChange={(e) => T(e.target.value)}
        />
        <Filter
          label="All categories"
          value={cat}
          set={(x) => {
            C(x);
            Q("");
          }}
          options={opts(d.categories)}
        />
        <Filter
          label="All courses"
          value={course}
          set={Q}
          options={d.courses
            .filter((c) => c.live && (!cat || c.live.category === cat))
            .map((c) => [c.id, c.live.title])}
        />
        {kind === "Tickets" && (
          <Filter
            label="All statuses"
            options={[
              "Open",
              "In progress",
              "Waiting for student",
              "Resolved",
              "Closed",
            ]}
            value={status}
            set={S}
          />
        )}
        <Btn
          kind="light"
          onClick={() => {
            F("");
            T("");
            Q("");
            S("");
            C("");
          }}
        >
          Clear filters
        </Btn>
      </div>
      {bad ? (
        <p>End date must be on or after the start date.</p>
      ) : (
        <Table cols={cols} rows={rows} />
      )}
    </>
  );
}
