import React, { useState } from "react";
import { Plus } from "lucide-react";
import {
  Btn,
  Field,
  Form,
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
  Empty,
} from "./ui";
import { states, norm } from "./rules";
export function Tickets() {
  const { staff, d, keyId, act, arg } = useApp(),
    [s, S] = useState(""),
    [agent, A] = useState(keyId === "assigned" ? d.me.id : ""),
    [priority, P] = useState(""),
    [q, Q] = useState(""),
    [open, O] = useState(keyId === "open");
  const [course, C] = useState(arg || "");
  const agents = opts(
    d.users.filter((u) => u.role === "Support Agent" && !u.blocked),
  );
  const title = (id) => {
    const c = find(d.courses, id);
    return c?.live?.title || c?.draft.title || "General";
  };
  if (keyId === "new" && !staff)
    return (
      <>
        <Head title="Create ticket" />
        <Form
          className="panel stack pad narrow"
          on={async (v) => {
            const r = await act("ticket", { ...v, course }, "Ticket submitted");
            sessionStorage.removeItem("subject");
            go("tickets/" + r.id);
          }}
        >
          <Field
            label="Topic"
            options={["Account", "Course", "Technical", "Other"]}
            name="topic"
          />
          <Field
            label="Subject"
            name="subject"
            defaultValue={sessionStorage.subject || ""}
          />
          <Field
            label="Course (optional)"
            required={false}
            value={course}
            options={d.courses.map((c) => [c.id, title(c.id)])}
            onChange={(e) => C(e.target.value)}
          />
          {d.enrolments.some((e) => e.course === course) && (
            <Field
              key={course}
              name="module"
              label="Module (optional)"
              required={false}
              defaultValue={location.hash.split("/")[3]}
              options={opts(find(d.courses, course).live.modules, "title")}
            />
          )}
          <Field area label="Describe the issue" name="text" />
          <Btn type="submit">Submit ticket</Btn>
          <a href="#tickets">Cancel</a>
        </Form>
      </>
    );
  if (keyId && !["open", "assigned"].includes(keyId)) {
    const t = find(d.tickets, keyId);
    if (!t) return <Empty text="Ticket unavailable" />;
    const c = find(d.courses, t.course)?.live;
    const closed = t.status === "Closed",
      resolved = t.status === "Resolved";
    return (
      <>
        <a href="#tickets">Back to tickets</a>
        <Head
          title={"#" + t.number + " " + t.subject}
          sub={[
            t.topic,
            title(t.course),
            find(c?.modules || [], t.module)?.title,
            t.priority + " priority",
            fmt(t.date),
          ]
            .filter(Boolean)
            .join(" / ")}
        >
          <Tag>{t.status}</Tag>
        </Head>
        <div className="panel pad stack">
          {t.messages.map((m, i) => (
            <div key={i} className={"message " + (m.internal ? "private" : "")}>
              <strong>
                {nameOf(d.users, m.user)} {m.internal && " · Internal note"}
              </strong>
              <small>{new Date(m.date).toLocaleString()}</small>
              <p className="pre">{m.text}</p>
            </div>
          ))}
        </div>
        {closed ? (
          !staff && (
            <Btn
              onClick={() => {
                location.hash = "tickets/new/" + (t.course || "");
                sessionStorage.subject = "Follow-up to #" + t.number;
              }}
            >
              Create follow-up ticket
            </Btn>
          )
        ) : (
          <Form
            key={t.messages.length + t.status}
            className="panel pad stack"
            on={async (v) => {
              await act(
                "reply",
                { ...v, id: t.id, internal: !!v.internal },
                "Ticket updated",
              );
            }}
          >
            {staff && (
              <div className="tools">
                <Field
                  label="Assign to"
                  name="agent"
                  required={false}
                  placeholder="Unassigned"
                  options={agents}
                  defaultValue={t.agent}
                />
                <Field
                  label="Priority"
                  name="priority"
                  options={["Low", "Normal", "High"]}
                  defaultValue={t.priority}
                />
                <Field
                  label="Status"
                  name="status"
                  options={states.slice(0, 4)}
                  defaultValue={t.status}
                />
              </div>
            )}
            <Field
              label={!staff && resolved ? "Reason for reopening" : "Reply"}
              area
              name="text"
              required={!staff}
            />
            {staff && (
              <label>
                <input type="checkbox" name="internal" /> Internal note, visible
                to staff only
              </label>
            )}
            <div className="row">
              <Btn type="submit">
                {staff
                  ? "Save update"
                  : resolved
                    ? "Reopen ticket"
                    : "Send reply"}
              </Btn>
              {!staff && resolved && (
                <Btn
                  kind="light"
                  onClick={() =>
                    act(
                      "reply",
                      { id: t.id, status: "Closed" },
                      "Ticket closed",
                    )
                  }
                >
                  Confirm and close
                </Btn>
              )}
            </div>
          </Form>
        )}
      </>
    );
  }
  const list = d.tickets.filter(
    (t) =>
      (!open || !["Closed", "Resolved"].includes(t.status)) &&
      (!s || t.status === s) &&
      (!agent || t.agent === agent) &&
      (!priority || t.priority === priority) &&
      norm(t.subject + " " + t.number).includes(norm(q)),
  );
  return (
    <>
      <Head title={staff ? "Support tickets" : "My tickets"}>
        {!staff && (
          <Btn icon={Plus} onClick={() => go("tickets/new")}>
            Create ticket
          </Btn>
        )}
      </Head>
      <div className="tools">
        <SearchBox value={q} set={Q} placeholder="Search tickets" />
        <Filter
          label={open ? "Unresolved" : "All statuses"}
          options={states}
          value={s}
          set={(x) => {
            O(false);
            S(x);
          }}
        />
        {staff && (
          <>
            <Filter label="All agents" options={agents} set={A} value={agent} />
            <Filter
              label="All priorities"
              options={["Low", "Normal", "High"]}
              set={P}
              value={priority}
            />
          </>
        )}
        <Btn
          kind="light"
          onClick={() => {
            Q("");
            S("");
            A("");
            P("");
            O(false);
          }}
        >
          Clear filters
        </Btn>
      </div>
      <Table
        cols={["Ticket", "Priority", "Status", staff ? "Agent" : "Created"]}
        rows={list.map((t) => [
          <a href={"#tickets/" + t.id}>
            #{t.number} {t.subject}
          </a>,
          t.priority,
          <Tag>{t.status}</Tag>,
          staff ? nameOf(d.users, t.agent) : fmt(t.date),
        ])}
      />
    </>
  );
}
export function Feedback() {
  const { d, keyId, act } = useApp(),
    [reviews, R] = useState(false),
    [only, O] = useState(keyId === "new");
  const title = (id) => find(d.courses, id)?.live?.title || id;
  return (
    <>
      <Head title="Feedback and ratings" />
      <div className="row">
        <Btn kind={reviews ? "light" : ""} onClick={() => R(false)}>
          Private feedback
        </Btn>
        {d.me.role !== "Support Agent" && (
          <Btn kind={reviews ? "" : "light"} onClick={() => R(true)}>
            Public ratings
          </Btn>
        )}
        {!reviews && (
          <label>
            <input type="checkbox" checked={only} onChange={() => O(!only)} />{" "}
            New only
          </label>
        )}
      </div>
      {reviews ? (
        <Table
          cols={["Course", "Student", "Rating", "Review", "Action"]}
          rows={d.reviews.map((r) => [
            title(r.course),
            nameOf(d.users, r.user),
            r.score + "/5",
            <>
              {r.comment}
              <small>{r.reason}</small>
            </>,
            <Btn
              kind="light"
              onClick={() => {
                const reason = r.hidden
                  ? ""
                  : prompt("Reason for hiding this review");
                if (reason !== null)
                  act(
                    "moderate",
                    { id: r.id, hidden: !r.hidden, reason },
                    "Review updated",
                  );
              }}
            >
              {r.hidden ? "Restore" : "Hide"}
            </Btn>,
          ])}
        />
      ) : (
        <Table
          cols={["Course", "Student", "Topic", "Message", "Status"]}
          rows={d.feedback
            .filter((x) => !only || x.status === "New")
            .map((x) => [
              title(x.course),
              nameOf(d.users, x.user),
              x.topic,
              x.text,
              <select
                aria-label="Feedback status"
                value={x.status}
                onChange={(e) =>
                  act(
                    "followup",
                    { id: x.id, status: e.target.value },
                    "Updated",
                  )
                }
              >
                {["New", "In review", "Addressed"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>,
            ])}
        />
      )}
    </>
  );
}
