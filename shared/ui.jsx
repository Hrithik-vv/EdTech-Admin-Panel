import React, {
  useState,
  useRef,
  useEffect,
  useContext,
  createContext,
} from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Check,
  LoaderCircle,
  Search,
  Moon,
  Sun,
  X,
  Upload,
  Eye,
  EyeOff,
  BookOpen,
  CheckCircle,
  Menu,
  ArrowRight,
  LogOut,
  Bell,
  UserRound,
} from "lucide-react";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/newsreader/latin-500.css";
import "@fontsource/newsreader/latin-500-italic.css";
import "./style.css";
export const ctx = createContext(),
  useApp = () => useContext(ctx);
export const go = (url = "") => {
  location.hash = url;
  window.scrollTo(0, 0);
};
export const fmt = (s) =>
  s
    ? new Date(s).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
export const opts = (rows, key = "name") => rows.map((x) => [x.id, x[key]]);
export const find = (arr, id) => arr.find((x) => x.id === id);
export const nameOf = (arr, id) => find(arr, id)?.name || "Unassigned";
export function Logo() {
  const { d } = useApp();
  return (
    <a className="logo" href="#">
      <svg width="34" height="35" viewBox="0 0 36 36" fill="currentColor">
        <path d="M1 13Q1 1 13 1H35Q35 12 23 12H12V24Q1 24 1 35Z" />
        <path d="M15 15H30Q30 25 15 25Z" />
        <path d="M1 35Q1 25 12 25V35Z" />
      </svg>
      {d.settings.name}
    </a>
  );
}
export function Btn({ icon: I, children, kind = "", ...p }) {
  return (
    <button type="button" className={"btn " + kind} {...p}>
      {I && <I size={17} />}
      {children}
    </button>
  );
}
export function Form({ on, children, className = "stack" }) {
  const [busy, set] = useState(false),
    pending = useRef(false);
  return (
    <form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending.current) return;
        pending.current = true;
        set(true);
        try {
          await on(Object.fromEntries(new FormData(e.target)));
        } catch {
        } finally {
          pending.current = false;
          set(false);
        }
      }}
    >
      <fieldset disabled={busy} className={className}>
        {children}
        {busy && <small role="status">Working…</small>}
      </fieldset>
    </form>
  );
}
export function Field({
  label,
  options,
  area,
  type = "text",
  required = true,
  placeholder,
  children,
  ...p
}) {
  const [show, set] = useState(false);
  const props = { required, placeholder, ...p };
  return (
    <label className="field">
      {label}
      {children ||
        (options ? (
          <select {...props}>
            <option value="">{placeholder || "Choose an option"}</option>
            {options.map((x) =>
              Array.isArray(x) ? (
                <option key={x[0]} value={x[0]}>
                  {x[1]}
                </option>
              ) : (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        ) : area ? (
          <textarea rows="4" {...props} />
        ) : type === "password" ? (
          <div className="inside">
            <input type={show ? "text" : "password"} {...props} />
            <Btn
              kind="icon"
              icon={show ? EyeOff : Eye}
              title={show ? "Hide password" : "Show password"}
              onClick={() => set(!show)}
            />
          </div>
        ) : (
          <input type={type} {...props} />
        ))}
    </label>
  );
}
export function SearchBox({ value, set, placeholder = "Search" }) {
  return (
    <div className="search">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        type="search"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );
}
export function Filter({ options, label, value, set }) {
  return (
    <Field
      options={options}
      placeholder={label}
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
      required={false}
    />
  );
}
export function Head({ title, sub, children }) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  );
}
export function Modal({ title, close, children }) {
  const { msg } = useApp();
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="between">
        <h2>{title}</h2>
        <Btn kind="icon" icon={X} title="Close" onClick={close} />
      </div>
      {msg?.bad && (
        <p role="alert" style={{ color: "var(--error)" }}>
          {msg.text}
        </p>
      )}
      {children}
    </dialog>
  );
}
export function Tag({ children }) {
  return (
    <span
      className={
        "tag " +
        ([
          "Published",
          "Active",
          "Completed",
          "Resolved",
          "Closed",
          "Addressed",
          "Visible",
        ].includes(children)
          ? "green"
          : ["High", "Blocked", "Archived", "Hidden"].includes(children)
            ? "red"
            : "")
      }
    >
      {children}
    </span>
  );
}
export function Empty({ text = "No records found", children }) {
  return (
    <div className="empty">
      <BookOpen />
      <h3>{text}</h3>
      {children}
    </div>
  );
}
export function Table({ cols, rows, clear }) {
  return (
    <div className="table panel">
      {rows.length ? (
        <table>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>
          {clear && (
            <Btn kind="light" onClick={clear}>
              Reset filters
            </Btn>
          )}
        </Empty>
      )}
    </div>
  );
}
export function Avatar({ u }) {
  const { file } = useApp();
  return u.photo ? (
    <img className="avatar" alt="" src={file(u.photo)} />
  ) : (
    <span className="avatar">
      {u.name
        .split(" ")
        .map((x) => x[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()}
    </span>
  );
}
export function Theme() {
  const { dark, toggle } = useApp();
  return (
    <Btn
      kind="icon"
      icon={dark ? Sun : Moon}
      onClick={toggle}
      title={dark ? "Light theme" : "Dark theme"}
    />
  );
}
export function Notifications() {
  const { d, act } = useApp(),
    [open, set] = useState(false);
  const close = () => set(false);
  return (
    <>
      <Btn
        kind="icon bell"
        icon={Bell}
        title="Notifications"
        onClick={() => set(true)}
      >
        {d.alerts.some((a) => !a.read) && (
          <b>{d.alerts.filter((a) => !a.read).length}</b>
        )}
      </Btn>
      {open && (
        <Modal title="Notifications" close={close}>
          <div className="stack">
            {!d.alerts.some((a) => !a.read) && <p>No new notifications</p>}
            {d.alerts.map((a) => (
              <Btn
                key={a.id}
                kind="light"
                onClick={async () => {
                  await act("seen", { id: a.id });
                  close();
                  go("tickets/" + a.ticket);
                }}
              >
                {!a.read ? "New · " : ""}
                {a.text}
              </Btn>
            ))}
            <Btn onClick={() => act("seen", {}).then(close)}>
              Mark all as read
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
export function UploadField({ kind, value, set }) {
  const { act, fail, file } = useApp(),
    [busy, setBusy] = useState(false);
  return (
    <div className="row">
      <label className="btn light filepick">
        <Upload size={16} />
        {busy
          ? "Uploading…"
          : value
            ? "Replace file"
            : "Choose " + (kind === "PDF" ? "PDF" : "image")}
        <input
          type="file"
          aria-label={"Upload " + kind}
          accept={kind === "PDF" ? ".pdf" : ".png,.jpg,.jpeg"}
          disabled={busy}
          onChange={async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            if (f.size > 5242880) return fail("Maximum file size is 5 MB");
            setBusy(true);
            const r = new FileReader();
            r.onload = async () => {
              try {
                const v = await act("upload", {
                  data: r.result.split(",")[1],
                  kind,
                });
                set(v.id);
              } finally {
                setBusy(false);
              }
            };
            r.onerror = () => {
              fail("File unavailable");
              setBusy(false);
            };
            r.readAsDataURL(f);
          }}
        />
      </label>
      {value && (
        <>
          <a target="_blank" rel="noreferrer" href={file(value)}>
            Open file
          </a>
          <Btn
            kind="icon"
            title="Remove file"
            icon={X}
            onClick={() => set("")}
          />
        </>
      )}
    </div>
  );
}
export function Art({ index = 0, hero = false, cover }) {
  const { file } = useApp();
  if (cover) return <img src={file(cover)} alt="" className="art" />;
  const [bg, a, b, c] = [
    ["#f2bb83", "#be481c", "#ffdeb3", "#692910"],
    ["#bfc7b0", "#304e41", "#f9e1b2", "#75917f"],
    ["#c6cee2", "#384b7a", "#f9f2df", "#8496bf"],
    ["#edc7b2", "#8b3944", "#fbe6be", "#ce7757"],
  ][index % 4];
  return (
    <svg
      className="art"
      viewBox="0 0 600 330"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="600" height="330" fill={bg} />
      {index % 4 === 0 ? (
        <>
          <circle fill={b} cx="414" cy="96" r="65" />
          <path fill={a} d="M0 330V220A180 180 0 0 1 360 220V330" />
          <path fill={c} d="M110 330V220A125 125 0 0 1 360 220V330" />
          <path fill={bg} d="M210 330V220A75 75 0 0 1 360 220V330" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              fill={i % 2 ? a : c}
              d={
                "M" +
                (226 + i * 47) +
                " " +
                (310 - i * 28) +
                "h380v30H" +
                (226 + i * 47) +
                "Z"
              }
            />
          ))}
        </>
      ) : index % 4 === 1 ? (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i} transform={"translate(" + i * 120 + " 0)"}>
              <path d="M0 0A120 165 0 0 0 120 165V0" fill={i % 2 ? a : c} />
              <path d="M120 165A120 165 0 0 0 0 330H120" fill={i % 2 ? b : a} />
            </g>
          ))}
          <circle cx="300" cy="165" r="96" fill={b} />
          <path d="M300 69A96 96 0 0 1 300 261Z" fill={c} />
        </>
      ) : index % 4 === 2 ? (
        <>
          {[...Array(13)].map((_, i) => (
            <ellipse
              key={i}
              cx={70 + i * 38}
              cy="165"
              rx="120"
              ry="225"
              fill="none"
              stroke={i % 3 ? a : b}
              strokeWidth="13"
              transform={"rotate(32 " + (70 + i * 38) + " 165)"}
            />
          ))}
        </>
      ) : (
        <>
          {[...Array(8)].map((_, i) => (
            <circle
              key={i}
              cx={300 + i * 18}
              cy={310 - i * 25}
              r={310 - i * 38}
              fill={[a, b, c][i % 3]}
            />
          ))}
        </>
      )}
    </svg>
  );
}
export function Login() {
  const { staff, d, path, keyId, act, notice } = useApp(),
    [info, setInfo] = useState("");
  const reset = path === "reset",
    forgot = path === "forgot";
  const submit = async (vals) => {
    if (forgot) {
      await act("forgot", vals);
      setInfo("If the account exists, a reset link has been sent.");
      return;
    }
    if (reset) {
      await act("reset", { ...vals, code: keyId });
      notice("Password updated. Sign in again.");
      go("login");
      return;
    }
    await act("login", vals);
    go(staff ? "dashboard" : sessionStorage.getItem("next") || "mine");
    sessionStorage.removeItem("next");
  };
  return (
    <div className="auth">
      <section>
        <div className="between">
          <Logo />
          <Theme />
        </div>
        <main>
          <div className="eyebrow">
            {staff ? "Staff portal" : "Student portal"}
          </div>
          <h1>
            {reset
              ? "Set a password"
              : forgot
                ? "Reset password"
                : "Welcome back"}
          </h1>
          <p>
            {reset
              ? "Choose at least 10 characters."
              : forgot
                ? "Enter your email to receive a reset link."
                : staff
                  ? "Sign in to your workspace."
                  : "Sign in to continue learning."}
          </p>
          <Form on={submit}>
            {!reset && (
              <Field
                name="email"
                label="Email address"
                placeholder="name@example.com"
                type="email"
                autoComplete="email"
              />
            )}
            {!forgot && (
              <Field
                label={reset ? "New password" : "Password"}
                name="password"
                type="password"
                placeholder="Enter password"
                autoComplete={reset ? "new-password" : "current-password"}
              />
            )}
            {reset && (
              <Field label="Confirm password" type="password" name="confirm" />
            )}
            {!forgot && !reset && <a href="#forgot">Forgot password?</a>}
            <Btn type="submit">
              {reset ? "Save password" : forgot ? "Send reset link" : "Sign in"}{" "}
              <ArrowRight size={17} />
            </Btn>
            {info && <p role="status">{info}</p>}
          </Form>
          {(forgot || reset) && <a href="#login">Back to sign in</a>}
          {d.demo && !reset && !forgot && (
            <details>
              <summary>Local demo accounts</summary>
              {(staff
                ? ["owner", "admin", "instructor", "support"]
                : ["student", "learner"]
              ).map((x) => (
                <Btn
                  key={x}
                  kind="light"
                  onClick={() =>
                    submit({
                      email: x + "@edtech.test",
                      password: "Studio!2026",
                    })
                  }
                >
                  {x}
                </Btn>
              ))}
            </details>
          )}
        </main>
        <a
          href={
            staff
              ? import.meta.env.VITE_PUBLIC_URL || "http://localhost:5174"
              : "#courses"
          }
        >
          Browse courses <ArrowUpRight size={15} />
        </a>
      </section>
      <aside className="poster">
        <small>
          {d.settings.name.toUpperCase()} &nbsp; / &nbsp; LEARNING SERIES &nbsp;
          01
        </small>
        <h1>
          Room to
          <br />
          <i>grow.</i>
        </h1>
        <Art />
      </aside>
    </div>
  );
}
export function App({ staff, Page }) {
  const [d, set] = useState(null),
    [hash, route] = useState(location.hash),
    [msg, show] = useState(null),
    [err, error] = useState(false);
  const [dark, setDark] = useState(() =>
    localStorage.theme
      ? localStorage.theme === "dark"
      : matchMedia("(prefers-color-scheme:dark)").matches,
  );
  const [path, keyId, arg] = hash.slice(1).split("/");
  const app = staff ? "admin" : "public",
    apiBase = import.meta.env.VITE_API_URL,
    url =
      (apiBase === "/" ? "" : apiBase || "http://localhost:5000") + "/api/";
  const file = (id) =>
    url + "file?app=" + app + "&id=" + encodeURIComponent(id);
  const timer = useRef(),
    seq = useRef(0);
  function notify(text, bad = false) {
    clearTimeout(timer.current);
    show({ text, bad });
    timer.current = setTimeout(() => show(null), bad ? 6500 : 3000);
  }
  const fail = (t) => notify(t, true),
    notice = (t) => notify(t);
  async function req(action, b) {
    const r = await fetch(url + action, {
      credentials: "include",
      method: b ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-App": app },
      body: JSON.stringify(b),
    });
    const v = await r.json();
    if (!r.ok) {
      if (r.status === 401 && action !== "login") {
        set(null);
        go("login");
        refresh();
      }
      throw Error(v.error || "Request failed");
    }
    return v;
  }
  async function refresh() {
    const n = ++seq.current;
    try {
      const v = await req("state");
      if (seq.current === n) {
        set(v);
        error(false);
        document.title =
          v.settings.name + (staff ? " | Workspace" : " | Courses");
      }
    } catch {
      error(true);
    }
  }
  async function act(a, b = {}, text) {
    try {
      const v = await req(a, b);
      if (a !== "upload") await refresh();
      if (text) notice(text);
      return v;
    } catch (e) {
      fail(e.message);
      throw e;
    }
  }
  useEffect(() => {
    const nav = () => {
      route(location.hash);
      window.scrollTo(0, 0);
      refresh();
    };
    const rejected = (e) => {
      e.preventDefault();
      fail(e.reason?.message || "Please retry");
    };
    refresh();
    window.addEventListener("hashchange", nav);
    window.addEventListener("focus", refresh);
    window.addEventListener("unhandledrejection", rejected);
    const t = setInterval(() => {
      if (!document.hidden) refresh();
    }, 45000);
    return () => {
      clearInterval(t);
      window.removeEventListener("hashchange", nav);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("unhandledrejection", rejected);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  const login = () => {
    sessionStorage.next = location.hash.slice(1) || "mine";
    go("login");
  };
  const toggle = () => {
    localStorage.theme = dark ? "light" : "dark";
    setDark(!dark);
  };
  const logout = async () => {
    await act("logout");
    go(staff ? "login" : "courses");
  };
  return (
    <ctx.Provider
      value={{
        staff,
        msg,
        d,
        act,
        path,
        keyId,
        arg,
        refresh,
        notice,
        fail,
        dark,
        toggle,
        login,
        logout,
        file,
      }}
    >
      {err && (
        <div className="errorbar">
          Connection interrupted.{" "}
          <Btn kind="light" onClick={refresh}>
            Retry
          </Btn>
        </div>
      )}
      {!d ? (
        !err && <div className="empty">Loading workspace…</div>
      ) : (staff && !d.me) ||
        ["forgot", "reset"].includes(path) ||
        (path === "login" && !d.me) ? (
        <Login key={path + keyId} />
      ) : (
        <Page />
      )}
      {msg && (
        <div
          className={"toast " + (msg.bad ? "bad" : "")}
          role="alert"
          onClick={() => show(null)}
        >
          {msg.text}
        </div>
      )}
    </ctx.Provider>
  );
}
