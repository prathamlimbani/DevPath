import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import {
  LayoutDashboard,
  BookOpen,
  Terminal,
  MessagesSquare,
  Trophy,
  Bookmark,
  Search,
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ChevronRight,
  Layers,
  Database,
  ChartNoAxesColumn,
  Cloud,
  Network,
  HardDrive,
  Cpu,
  Globe,
  Menu,
  X,
  LogOut,
  Shield,
  Check,
  CodeXml,
  Route,
  GraduationCap,
  Zap,
  Lock,
  GitBranch,
  Coffee,
  UserRound,
  BookMarked,
} from "lucide-react";
import python from "simple-icons/icons/python.svg?raw";
import cLogo from "simple-icons/icons/c.svg?raw";
import git from "simple-icons/icons/git.svg?raw";
import "./style.css";
import Terrain from "./Terrain";
import Lab from "./Lab";
import { tracks, lessons, level, projects } from "./data";
const nav = [
  ["home", "Dashboard", LayoutDashboard],
  ["paths", "Learning paths", BookOpen],
  ["lab/2", "SQL Lab", Terminal],
  ["interviews", "Interview prep", MessagesSquare],
  ["ranks", "Leaderboard", Trophy],
  ["saved", "Bookmarks", Bookmark],
];
const icons = [
  python,
  Coffee,
  Database,
  Layers,
  cLogo,
  ChartNoAxesColumn,
  Network,
  Cloud,
  HardDrive,
  Cpu,
  Globe,
  git,
  CodeXml,
];
function Logo({ t }) {
  const I = icons[tracks.indexOf(t)];
  return (
    <span className="tile" style={{ "--t": t.color }}>
      {typeof I === "string" ? (
        <span dangerouslySetInnerHTML={{ __html: I }} />
      ) : (
        <I />
      )}
    </span>
  );
}
async function api(action, values = {}) {
  const r = await fetch("/api/app", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-DevPath": "1" },
    body: JSON.stringify({ action, ...values }),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Please try again.");
  return data;
}
const getRoute = () => location.hash.slice(1) || "home";
function Auth({ mode, setMode, refresh }) {
  const [error, err] = useState(""),
    [busy, wait] = useState(false);
  const admin = mode === "admin",
    register = mode === "register";
  async function submit(e) {
    e.preventDefault();
    wait(true);
    err("");
    try {
      await api(mode, Object.fromEntries(new FormData(e.target)));
      await refresh();
      setMode("");
      if (admin) location.hash = "users";
      else if (getRoute() === "admin") location.hash = "home";
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setMode("");
      }}
    >
      <form className="dialog panel" onSubmit={submit}>
        <button
          type="button"
          aria-label="Close"
          className="bare close"
          onClick={() => setMode("")}
        >
          <X />
        </button>
        <img src="/mark.svg" width="44" alt="DevPath" />
        <h2>
          {admin
            ? "Admin sign in"
            : register
              ? "Create account"
              : "Welcome back"}
        </h2>
        <p>
          {admin
            ? "Manage student access and view progress."
            : register
              ? "Your user ID will be visible on the leaderboard."
              : "Sign in to sync your progress and earn XP."}
        </p>
        <label>
          User ID
          <input
            autoFocus
            name="name"
            required
            pattern="[a-zA-Z0-9_]{3,24}"
            autoComplete="username"
            placeholder="3–24 letters, numbers or _"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={admin ? 14 : 10}
            maxLength={128}
            name="password"
            autoComplete={register ? "new-password" : "current-password"}
            placeholder={
              admin ? "At least 14 characters" : "At least 10 characters"
            }
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button disabled={busy} className="primary">
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
          <ArrowRight />
        </button>
        <button
          type="button"
          className="bare"
          onClick={() => setMode(register || admin ? "login" : "register")}
        >
          {admin
            ? "Student sign in"
            : register
              ? "Already registered? Sign in"
              : "New here? Create account"}
        </button>
      </form>
    </div>
  );
}
function App() {
  const [route, go] = useState(getRoute),
    [state, update] = useState({ done: [], bookmarks: [] }),
    [mode, auth] = useState(getRoute() === "admin" ? "admin" : ""),
    [menu, toggle] = useState(false),
    [term, search] = useState(""),
    [category, filter] = useState("All paths"),
    [error, err] = useState(""),
    [rows, list] = useState(null),
    [stored, save] = useState([]),
    [subject, choose] = useState("all");
  const [page, id, extra] = route.split("/");
  const { me, done } = state;
  const key = "devpath:" + (me?.name || "guest");
  const lesson = lessons.find((l) => l.id === id);
  const track = tracks.find((t) => t.id === (lesson?.track || id));
  const completed = (t) => t.items.filter((l) => done.includes(l.id)).length;
  const last = tracks.find(
    (t) => t.id === localStorage.getItem(key + ":track"),
  );
  const next =
    last?.items.find((l) => !done.includes(l.id)) ||
    lessons.find((l) => !done.includes(l.id)) ||
    lessons[0];
  useEffect(() => {
    if (lesson && page === "read")
      localStorage.setItem(key + ":track", lesson.track);
  }, [key, route]);
  async function refresh() {
    update(await api("state"));
    err("");
  }
  useEffect(() => {
    refresh().catch((e) => err(e.message));
    const hash = () => {
      go(getRoute());
      toggle(false);
      search("");
      filter("All paths");
      window.scrollTo(0, 0);
      auth(getRoute() === "admin" ? "admin" : "");
    };
    const press = (e) => {
      if (e.key === "Escape") {
        auth("");
        toggle(false);
        search("");
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector("#search").focus();
      }
    };
    window.addEventListener("hashchange", hash);
    window.addEventListener("keydown", press);
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("keydown", press);
    };
  }, []);
  useEffect(() => {
    if (me && !me.admin) {
      save(state.bookmarks || []);
    } else {
      try {
        save(JSON.parse(localStorage.getItem(key) || "[]"));
      } catch {
        save([]);
      }
    }
  }, [key, me?.admin, state.bookmarks]);
  useEffect(() => {
    let active = true;
    list(null);
    if (page === "ranks" || (page === "users" && me?.admin))
      api(page)
        .then((x) => {
          if (active) list(x);
        })
        .catch((e) => err(e.message));
    return () => {
      active = false;
    };
  }, [route, me?.name]);
  async function mark(l) {
    const isSaved = stored.includes(l.id);
    if (me && !me.admin) {
      try {
        const res = await api("bookmark", { lesson: l.id, saved: !isSaved });
        save(res.bookmarks || []);
        update((s) => ({ ...s, bookmarks: res.bookmarks || [] }));
        err("");
      } catch (e) {
        err(e.message);
      }
      return;
    }
    const a = isSaved ? stored.filter((x) => x !== l.id) : [...stored, l.id];
    localStorage.setItem(key, JSON.stringify(a));
    save(a);
  }
  const bookmark = (l) => (
    <button
      title={stored.includes(l.id) ? "Remove bookmark" : "Bookmark chapter"}
      className="bare"
      onClick={() => mark(l)}
    >
      <Bookmark fill={stored.includes(l.id) ? "#bcfa66" : "none"} />
    </button>
  );
  function item(l) {
    const t = tracks.find((t) => t.id === l.track);
    return (
      <div key={l.id} className="listitem">
        <a href={"#read/" + l.id}>
          <Logo t={t} />
          <div>
            <small>
              {t.title} / {level(l)}
            </small>
            <strong>{l.title}</strong>
          </div>
          {done.includes(l.id) && <Check className="accent" />}
        </a>
        {bookmark(l)}
        <ChevronRight />
      </div>
    );
  }
  const matches = lessons.filter((l) =>
    [l.title, l.body, l.interview, tracks.find((t) => t.id === l.track).title]
      .join(" ")
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  const home = page === "home";
  function render() {
    if (page === "read" && lesson)
      return (
        <Chapter
          key={lesson.id}
          {...{ lesson, track, me, auth, refresh, done, bookmark }}
        />
      );
    if (page === "path" && track)
      return (
        <>
          <a className="back" href="#paths">
            <ArrowLeft />
            Learning paths
          </a>
          <div className="heading">
            <div className="row">
              <Logo t={track} />
              <h1>{track.title}</h1>
            </div>
            <a href={track.url} target="_blank" rel="noreferrer">
              Reference <ArrowUpRight />
            </a>
          </div>
          <p>
            {completed(track)} of {track.items.length} chapters completed · Pass
            each quiz to earn 10 XP.
          </p>
          {track.items.map(item)}
          <section className="panel">
            <small>FINAL PROJECT · SELF ASSESSMENT</small>
            <h3>{projects[track.id][0]}</h3>
            <p>{projects[track.id][1]}</p>
            <details>
              <summary>How to check your work</summary>
              <p>{projects[track.id][2]}</p>
            </details>
            {track.id === "sql" && (
              <a href="#lab/2" className="accent">
                Open SQL Lab ↗
              </a>
            )}
          </section>
        </>
      );
    if (page === "lab")
      return (
        <Lab
          key={route}
          index={tracks[2].items[id]?.id ? Number(id) : 2}
          example={extra === "example"}
        />
      );
    if (page === "interviews")
      return (
        <>
          <div className="heading">
            <h1>Interview prep</h1>
            <select
              aria-label="Filter interviews"
              value={subject}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="all">All topics</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <p>Speak your answer aloud, then open the question to compare.</p>
          {lessons
            .filter((l) => subject === "all" || l.track === subject)
            .map((l) => (
              <details key={l.id}>
                <summary>{l.interview}</summary>
                <p>{l.response}</p>
                <a className="accent" href={"#read/" + l.id}>
                  {l.title} ↗
                </a>
              </details>
            ))}
        </>
      );
    if (page === "saved")
      return (
        <>
          <h1>Bookmarks</h1>
          <p>
            {me && !me.admin
              ? "Synced to your account (" + me.name + ")."
              : "Saved on this browser for " +
                (me?.name || "guest access") +
                "."}
          </p>
          {stored.length ? (
            lessons.filter((l) => stored.includes(l.id)).map(item)
          ) : (
            <a className="panel" href="#paths">
              Bookmark a chapter to find it here. Browse paths ↗
            </a>
          )}
        </>
      );
    if (page === "admin" || (page === "users" && !me?.admin))
      return (
        <button
          onClick={() => {
            toggle(false);
            auth("admin");
          }}
        >
          Admin sign in
        </button>
      );
    if (page === "ranks" || page === "users") {
      const admin = page === "users";
      return (
        <>
          <h1>{admin ? "Manage students" : "Leaderboard"}</h1>
          <p>
            {admin
              ? "Suspending a student ends their sessions and hides their ranking."
              : "Earn 10 XP for each unique chapter quiz passed. Ties share a rank."}
          </p>
          <div className="panel scroll">
            {!rows ? (
              "Loading…"
            ) : !rows.length ? (
              "No students yet."
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>{admin ? "Status" : "Rank"}</th>
                    <th>Student</th>
                    <th>Chapters</th>
                    <th>XP</th>
                    {admin && <th>Access</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      className={me?.name === r.name ? "accent" : ""}
                      key={r.name}
                    >
                      <td>
                        {admin
                          ? r.blocked
                            ? "Suspended"
                            : "Active"
                          : "#" +
                            (1 +
                              rows.findIndex(
                                (x) => x.completed === r.completed,
                              ))}
                      </td>
                      <td>
                        {r.name}
                        {me?.name === r.name ? " (you)" : ""}
                      </td>
                      <td>
                        {r.completed} / {lessons.length}
                      </td>
                      <td>{r.completed * 10}</td>
                      {admin && (
                        <td>
                          <button
                            onClick={async () => {
                              try {
                                await api("block", {
                                  name: r.name,
                                  block: !r.blocked,
                                });
                                list(await api("users"));
                              } catch (e) {
                                err(e.message);
                              }
                            }}
                          >
                            {r.blocked ? "Restore" : "Suspend"}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      );
    }
    return (
      <>
        {home && (
          <div className="hero">
            <Terrain />
            <div className="herotext">
              <div className="eyebrow">
                <span /> SOFTWARE ENGINEERING
              </div>
              <h1>
                {done.length === lessons.length ? (
                  "All paths complete."
                ) : done.length ? (
                  "Keep climbing."
                ) : (
                  <>
                    Build your <em>dev skills.</em>
                  </>
                )}
              </h1>
              <p>
                {done.length
                  ? "Next up · " + next.title
                  : "Learn the fundamentals, practice SQL, and prepare for technical interviews."}
              </p>
              <a className="primary" href={"#read/" + next.id}>
                {done.length ? "Continue learning" : "Start learning"}{" "}
                <ArrowRight />
              </a>
            </div>
          </div>
        )}
        <div className="heading">
          <h2 className={home ? "" : "big"}>Learning paths</h2>
          {home && (
            <a href="#paths">
              View all {tracks.length} <ArrowRight />
            </a>
          )}
        </div>
        <div className="filters">
          {[
            "All paths",
            "Programming",
            "Data",
            "Foundations",
            "Infrastructure",
          ].map((x) => (
            <button
              key={x}
              className={category === x ? "selected" : ""}
              onClick={() => filter(x)}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="grid">
          {tracks
            .filter((t) => category === "All paths" || t.group === category)
            .slice(0, home && category === "All paths" ? 6 : tracks.length)
            .map((t) => (
              <a
                className="card"
                key={t.id}
                href={"#path/" + t.id}
                style={{ "--t": t.color }}
              >
                <div className="between">
                  <Logo t={t} />
                  <ArrowUpRight />
                </div>
                <h3>{t.title}</h3>
                <small>
                  {t.items.length} chapters <b>·</b> Beginner to advanced
                </small>
                <div className="progress">
                  <div>
                    <i
                      style={{
                        width: (completed(t) / t.items.length) * 100 + "%",
                      }}
                    />
                  </div>
                  {Math.round((completed(t) * 100) / t.items.length)}%
                </div>
              </a>
            ))}
        </div>
      </>
    );
  }
  return (
    <div className="app">
      {menu && <div className="overlay shade" onClick={() => toggle(false)} />}
      <aside className={menu ? "open" : ""}>
        <a className="brand" href="#home">
          <img src="/mark.svg" alt="" />
          DevPath
        </a>
        <div className="caption">WORKSPACE</div>
        {nav.map(([path, label, I]) => (
          <a
            onClick={() => toggle(false)}
            className={
              "nav " +
              (page === path.split("/")[0] ||
              (path === "paths" && ["read", "path"].includes(page))
                ? "active"
                : "")
            }
            key={path}
            href={"#" + path}
          >
            <I />
            {label}
          </a>
        ))}
        <div className="bottom">
          <div className="sidebox">
            <div className="between">
              <strong>My progress</strong>
              <Zap className="accent" />
            </div>
            <div className="progress">
              <div>
                <i
                  style={{ width: (done.length / lessons.length) * 100 + "%" }}
                />
              </div>
              {done.length * 10} XP
            </div>
            <small>
              {done.length} / {lessons.length} chapters
            </small>
          </div>
          {me?.admin ? (
            <a className="nav" href="#users">
              <Shield />
              Manage students
            </a>
          ) : (
            <button
              className="nav"
              onClick={() => {
                toggle(false);
                auth("admin");
              }}
            >
              <Shield />
              Admin sign in
            </button>
          )}
          {me && (
            <button
              className="nav"
              onClick={async () => {
                try {
                  toggle(false);
                  await api("logout");
                  await refresh();
                  location.hash = "home";
                } catch (e) {
                  err(e.message);
                }
              }}
            >
              <LogOut />
              Sign out
            </button>
          )}
        </div>
      </aside>
      <main>
        <header>
          <button
            aria-label="Menu"
            className="bare mobile"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="search">
            <Search />
            <input
              id="search"
              value={term}
              onChange={(e) => search(e.target.value)}
              placeholder="Search topics, chapters..."
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) {
                  location.hash = "read/" + matches[0].id;
                  search("");
                }
              }}
            />
            <kbd>Ctrl K</kbd>
            {term.trim() && (
              <div
                className="results"
                onClick={(e) => {
                  if (e.target.closest("a")) search("");
                }}
              >
                {matches.length ? matches.map(item) : "No chapters found"}
              </div>
            )}
          </div>
          <div className="row account">
            {me ? (
              <>
                <UserRound />
                <strong>{me.name}</strong>
              </>
            ) : (
              <>
                <button className="bare" onClick={() => auth("login")}>
                  Sign in
                </button>
                <button className="primary" onClick={() => auth("register")}>
                  Get started <ArrowUpRight />
                </button>
              </>
            )}
          </div>
        </header>
        <article>
          {error && <p className="error">{error}</p>}
          {render()}
        </article>
      </main>
      {mode && <Auth key={mode} {...{ mode, setMode: auth, refresh }} />}
    </div>
  );
}
function Chapter({ lesson: l, track: t, me, auth, refresh, done, bookmark }) {
  const [answer, pick] = useState(""),
    [explain, reveal] = useState(false),
    [msg, set] = useState(""),
    [busy, wait] = useState(false);
  const [choices] = useState(() => {
    const a = [...l.options];
    for (let i = 2; i; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  });
  const next = lessons[lessons.indexOf(l) + 1];
  async function check(a) {
    if (busy) return;
    pick(a);
    wait(true);
    set("");
    try {
      const ok =
        me && !me.admin
          ? (await api("quiz", { lesson: l.id, answer: a })).correct
          : l.right === a;
      if (ok && me && !me.admin) await refresh();
      set(
        ok
          ? "Correct" +
              (!me || me.admin
                ? " · Sign in as a student and answer again to save XP."
                : done.includes(l.id)
                  ? " · Already completed"
                  : " · +10 XP")
          : "Try again. Use Explain for a hint.",
      );
    } catch (e) {
      set(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="reader">
      <div className="between">
        <a href={"#path/" + t.id} className="back">
          <ArrowLeft />
          {t.title}
        </a>
        {bookmark(l)}
      </div>
      <div className="eyebrow">
        CHAPTER {l.i + 1} / {t.items.length} · {level(l)}
      </div>
      <h1>{l.title}</h1>
      <p>{l.body}</p>
      <pre>{l.code}</pre>
      <div className="row">
        {t.id === "sql" && (
          <>
            <a className="primary" href={"#lab/" + l.i + "/example"}>
              Run example <Terminal />
            </a>
            <a className="button" href={"#lab/" + l.i}>
              Solve challenge
            </a>
          </>
        )}
        <a target="_blank" rel="noreferrer" href={t.url}>
          Study reference <ArrowUpRight />
        </a>
      </div>
      <section className="panel">
        <small>CHAPTER QUIZ · 10 XP</small>
        <h3>{l.question}</h3>
        {choices.map((a) => (
          <button
            disabled={busy}
            className={
              "choice " +
              (answer === a ? (a === l.right ? "correct" : "wrong") : "")
            }
            key={a}
            onClick={() => check(a)}
          >
            {a}
          </button>
        ))}
        <p aria-live="polite">{msg}</p>
        <div className="row">
          <button onClick={() => reveal(!explain)}>
            {explain ? "Hide explanation" : "Explain"}
          </button>
          {!me && (
            <button className="bare" onClick={() => auth("login")}>
              Sign in to save progress
            </button>
          )}
        </div>
        {explain && <p>{l.why}</p>}
      </section>
      <section className="panel">
        <small>INTERVIEW QUESTION</small>
        <h3>{l.interview}</h3>
        <details>
          <summary>Explain answer</summary>
          <p>{l.response}</p>
        </details>
      </section>
      <div className="between">
        <a href={"#path/" + t.id}>All chapters</a>
        <a
          className="primary"
          href={next?.track === t.id ? "#read/" + next.id : "#path/" + t.id}
        >
          {next?.track === t.id ? "Next chapter" : "View final project"}
          <ArrowRight />
        </a>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
