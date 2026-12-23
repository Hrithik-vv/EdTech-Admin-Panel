import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Users,
  Layers3,
  BookOpen,
  MessageCircleQuestion,
  Headphones,
  MessageSquare,
  ChartNoAxesCombined,
  Settings,
  History,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  PanelLeft,
  LogOut,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Menu,
  X,
  CalendarDays,
  UserRound,
  GraduationCap,
  BookOpenCheck,
  Globe,
  Check,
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
  Table,
  Filter,
  Empty,
} from "../shared/ui";
import {
  UsersPage,
  Categories,
  Profile,
  SettingsPage,
  Reports,
  Activity,
} from "./manage";
import { Courses, Editor, FAQs } from "./courses";
import { Tickets, Feedback } from "../shared/support";
const links = [
  ["dashboard", "Overview", LayoutDashboard, Dashboard, "Workspace"],
  ["courses", "Courses", BookOpen, Courses],
  ["categories", "Categories", Layers3, Categories],
  ["users", "Users", Users, UsersPage],
  ["roles", "Roles", ShieldCheck, UsersPage],
  ["tickets", "Support tickets", Headphones, Tickets, "Community"],
  ["feedback", "Feedback", MessageSquare, Feedback],
  ["faqs", "FAQs", MessageCircleQuestion, FAQs],
  ["reports", "Reports", ChartNoAxesCombined, Reports, "Administration"],
  ["activity", "Activity log", History, Activity],
  ["settings", "Settings", Settings, SettingsPage],
];
function Admin() {
  const { d, path, keyId, logout } = useApp(),
    u = d.me;
  const [mini, collapse] = useState(
      () => localStorage["mini" + u.id] === "true",
    ),
    [drawer, open] = useState(false),
    [menu, toggle] = useState(false),
    ref = useRef();
  useEffect(() => {
    function esc(e) {
      if (e.key === "Escape") {
        toggle(false);
        open(false);
        ref.current?.focus();
      }
    }
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    open(false);
    toggle(false);
  }, [path, keyId]);
  const allowed = links.filter(
    ([k]) =>
      u.role === "Super Admin" ||
      (u.role === "Admin"
        ? !["roles", "settings"].includes(k)
        : u.role === "Instructor"
          ? ["dashboard", "courses"].includes(k)
          : ["dashboard", "tickets", "feedback"].includes(k)),
  );
  const page =
    path === "editor"
      ? "courses"
      : !path || path === "login"
        ? "dashboard"
        : path;
  const item = allowed.find(([k]) => k === page),
    Screen =
      path === "profile"
        ? Profile
        : item
          ? path === "editor"
            ? Editor
            : item[3]
          : null;
  return (
    <div
      className={"admin " + (mini ? "mini " : "") + (drawer ? "drawer" : "")}
    >
      {drawer && <div className="scrim" onClick={() => open(false)} />}
      <aside className="sidebar">
        <div className="between">
          <Logo />
          <Btn
            icon={X}
            kind="icon mobile"
            title="Close menu"
            onClick={() => {
              open(false);
              ref.current?.focus();
            }}
          />
        </div>
        <nav>
          {allowed.map(([k, n, I, C, section]) => (
            <React.Fragment key={k}>
              {section && <small>{section}</small>}
              <a
                title={n}
                href={"#" + k}
                className={page === k ? "active" : ""}
                onClick={() => {
                  open(false);
                  setTimeout(() => ref.current?.focus(), 0);
                }}
              >
                <I size={19} />
                <span>{n}</span>
                {k === "tickets" && (
                  <b>
                    {
                      d.tickets.filter(
                        (t) => !["Resolved", "Closed"].includes(t.status),
                      ).length
                    }
                  </b>
                )}
              </a>
            </React.Fragment>
          ))}
        </nav>
        <a
          className="external"
          title="Student website"
          href={import.meta.env.VITE_PUBLIC_URL || "http://localhost:5174"}
          target="_blank"
          rel="noreferrer"
        >
          <Globe size={18} />
          <span>Student website</span>
          <ArrowUpRight size={15} />
        </a>
        <a href="#profile" className="person" title="My profile">
          <Avatar u={u} />
          <div>
            <strong>{u.name}</strong>
            <small>{u.role}</small>
          </div>
          <ChevronRight size={16} />
        </a>
      </aside>
      <div className="workspace">
        <header>
          <div className="row">
            <button
              className="icon btn mobile"
              aria-label="Open menu"
              ref={ref}
              onClick={() => open(true)}
            >
              <Menu />
            </button>
            <Btn
              kind="icon desk"
              icon={PanelLeft}
              title="Toggle sidebar"
              onClick={() => {
                localStorage["mini" + u.id] = !mini;
                collapse(!mini);
              }}
            />
            <span className="crumb">{d.settings.name}</span>
            <ChevronRight className="crumb" size={14} />
            <strong>
              {path === "profile"
                ? "My profile"
                : path === "editor"
                  ? "Course editor"
                  : item?.[1] || "Restricted"}
            </strong>
          </div>
          <div className="row">
            <Theme />
            <Notifications />
            <button
              aria-label="Account"
              className="account"
              onClick={() => toggle(!menu)}
            >
              <Avatar u={u} />
              <ChevronDown size={14} />
            </button>
            {menu && (
              <>
                <div className="backdrop" onClick={() => toggle(false)} />
                <div className="popover panel stack">
                  <strong>{u.name}</strong>
                  {u.role}
                  <a href="#profile">My profile</a>
                  <Btn kind="light" icon={LogOut} onClick={logout}>
                    Sign out
                  </Btn>
                </div>
              </>
            )}
          </div>
        </header>
        <main key={path + "-" + keyId + "-" + u.id}>
          {Screen ? (
            <Screen />
          ) : (
            <Empty text="Access denied">
              <a href="#dashboard">Return to overview</a>
            </Empty>
          )}
        </main>
      </div>
    </div>
  );
}
function Dashboard() {
  const { d } = useApp(),
    u = d.me;
  if (u.role === "Instructor") return <Courses />;
  if (u.role === "Support Agent")
    return (
      <>
        <Head title="Support overview" />
        <div className="grid2">
          <a className="panel pad" href="#tickets/assigned">
            <h2>
              {d.tickets.filter((t) => t.agent === u.id).length} assigned
              tickets
            </h2>
          </a>
          <a className="panel pad" href="#feedback/new">
            <h2>
              {d.feedback.filter((f) => f.status === "New").length} new
              suggestions
            </h2>
          </a>
        </div>
        <Tickets />
      </>
    );
  return <Overview />;
}
function Overview() {
  const { d } = useApp(),
    [days, range] = useState("30");
  const courseList = d.courses.filter(
    (c) => c.live && !c.archived && !c.unlisted,
  );
  const open = d.tickets.filter(
    (t) => !["Resolved", "Closed"].includes(t.status),
  );
  const stats = [
    [
      "Students",
      d.users.filter((u) => u.role === "Student").length,
      Users,
      "users/students",
    ],
    ["Published courses", courseList.length, BookOpen, "courses/Published"],
    ["Enrolments", d.enrolments.length, GraduationCap, "reports"],
    ["Unresolved tickets", open.length, Headphones, "tickets/open"],
  ];
  const today = new Date().toISOString().slice(0, 10);
  const series = Array.from({ length: +days }, (_, i) => {
    let date = new Date(Date.now() - 86400000 * (+days - i - 1))
      .toISOString()
      .slice(0, 10);
    return {
      date,
      n: d.enrolments.filter((e) => e.date.startsWith(date)).length,
    };
  });
  const peak = Math.ceil(Math.max(4, ...series.map((x) => x.n)) / 4) * 4,
    total = series.reduce((s, x) => s + x.n, 0);
  const ranked = courseList
    .map((c) => ({
      ...c,
      n: d.enrolments.filter((e) => e.course === c.id).length,
    }))
    .sort((a, b) => b.n - a.n);
  return (
    <>
      <Head
        title="Dashboard"
        sub={new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      >
        <Btn icon={Plus} onClick={() => go("editor")}>
          New course
        </Btn>
      </Head>
      <div className="stats">
        {stats.map(([label, n, I, k]) => (
          <a className="panel stat" key={label} href={"#" + k}>
            <div className="between">
              <span className="tile">
                <I size={19} />
              </span>
              <ArrowUpRight size={17} />
            </div>
            <div className="num">{n}</div>
            {label}
          </a>
        ))}
      </div>
      <div className="split">
        <section className="panel pad">
          <div className="between">
            <h2>Enrolment activity</h2>
            <select
              aria-label="Date range"
              value={days}
              onChange={(e) => range(e.target.value)}
            >
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>
                  Last {n} days
                </option>
              ))}
            </select>
          </div>
          <p>{total} new enrolments</p>
          <div className="chart">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{ bottom: i * 25 + "%" }}>
                <small>{(peak * i) / 4}</small>
              </div>
            ))}
            {series.map((x, i) => (
              <span
                key={i}
                title={x.date + " · " + x.n}
                style={{ height: (x.n / peak) * 100 + "%" }}
              >
                {(i === 0 ||
                  i === +days - 1 ||
                  (i % Math.ceil(+days / 4) === 0 && i < days - 3)) && (
                  <small>{fmt(x.date).slice(0, 6)}</small>
                )}
              </span>
            ))}
          </div>
        </section>
        <section className="panel pad">
          <div className="between">
            <h2>Top courses</h2>
            <a href="#courses">View all</a>
          </div>
          <p>By enrolments</p>
          {ranked.slice(0, 4).map((c) => (
            <a
              key={c.id}
              className="courseRow"
              href={"#courses/detail/" + c.id}
            >
              <Art index={c.art} cover={c.live.cover} />
              <strong>{c.live.title}</strong>
              <span>{c.n}</span>
            </a>
          ))}
          {!ranked.length && <Empty />}
        </section>
      </div>
      <section className="panel pad">
        <div className="between">
          <h2>Recent tickets</h2>
          <a href="#tickets">
            All tickets <ArrowRight size={14} />
          </a>
        </div>
        {d.tickets.slice(0, 4).map((t) => (
          <a key={t.id} className="ticketRow" href={"#tickets/" + t.id}>
            <small>#{t.number}</small>
            <strong>{t.subject}</strong>
            <span>{nameOf(d.users, t.user)}</span>
            <Tag>{t.status}</Tag>
          </a>
        ))}
        {!d.tickets.length && <Empty />}
      </section>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App staff Page={Admin} />);
