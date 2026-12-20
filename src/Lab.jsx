import React, { useRef, useState, useEffect } from "react";
import { tasks } from "./tasks";
import { tracks } from "./data";
import { Play, RotateCcw, Check, Database } from "lucide-react";
export default function Lab({ index, example }) {
  const l = tracks[2].items[index];
  const [sql, set] = useState(
    example ? l.code : index === 2 ? "SELECT * FROM students;" : "",
  );
  const [out, show] = useState({}),
    [busy, wait] = useState(false),
    [hint, reveal] = useState(false);
  const worker = useRef(),
    timer = useRef();
  function run(check = false, reset = false) {
    if (busy) return;
    wait(true);
    const w = (worker.current ??= new Worker(
      new URL("./sql.worker.js", import.meta.url),
      { type: "module" },
    ));
    const finish = (data) => {
      clearTimeout(timer.current);
      wait(false);
      show(data);
    };
    function stop() {
      w.terminate();
      worker.current = null;
      finish({
        error: "Execution stopped. The lab will restart with fresh data.",
      });
    }
    w.onmessage = (e) => finish(e.data);
    w.onerror = stop;
    timer.current = setTimeout(stop, 6000);
    w.postMessage({
      sql: reset ? "SELECT * FROM students;" : sql,
      i: index,
      check,
      reset,
    });
  }
  useEffect(() => {
    run(false, true);
    return () => {
      clearTimeout(timer.current);
      worker.current?.terminate();
    };
  }, []);
  return (
    <>
      <div className="heading">
        <h1>SQL Lab</h1>
        <select
          aria-label="Exercise"
          value={index}
          onChange={(e) => (location.hash = "lab/" + e.target.value)}
        >
          {tasks.map((_, i) => (
            <option key={i} value={i}>
              {i + 1}. {tracks[2].items[i].title}
            </option>
          ))}
        </select>
      </div>
      <div className="panel">
        <a className="accent" href={"#read/" + l.id}>
          Review lesson ↗
        </a>
        <h3>{tasks[index][0]}</h3>
        <p>
          Run SQL keeps your changes here. Check solution runs the editor on
          fresh sample data. Reset restores the tables. Leaving the lab clears
          this session.
        </p>
        <div className="row">
          {(
            out.schema || [
              ["students", ["id", "name", "score", "team_id"]],
              ["teams", ["id", "title"]],
            ]
          ).map(([n, c]) => (
            <code key={n}>
              <Database size={14} /> {n} ({c.join(", ")})
            </code>
          ))}
        </div>
        <textarea
          aria-label="SQL editor"
          spellCheck={false}
          placeholder="Write your SQL here…"
          value={sql}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
          }}
        />
        <div className="row">
          <button
            className="primary"
            disabled={busy || !sql.trim()}
            onClick={() => run()}
          >
            <Play />
            Run SQL
          </button>
          <button disabled={busy || !sql.trim()} onClick={() => run(true)}>
            <Check />
            Check solution
          </button>
          <button disabled={busy} onClick={() => run(false, true)}>
            <RotateCcw />
            Reset DB
          </button>
          <button onClick={() => reveal(!hint)}>
            {hint ? "Hide" : "Show"} solution
          </button>
        </div>
        {hint && <pre>{tasks[index][1]}</pre>}
      </div>
      <section className="panel scroll" aria-live="polite">
        <h3>
          {busy
            ? "Running…"
            : out.passed === true
              ? "Correct solution"
              : out.passed === false
                ? "Try again — check values, order and table changes"
                : "Query results"}
        </h3>
        {!busy &&
          (out.error ? (
            <p className="error">{out.error}</p>
          ) : out.result?.length ? (
            out.result.map((r, j) => (
              <div key={j}>
                <p>
                  {r.total} rows {r.total > 150 ? "(first 150 shown)" : ""}
                </p>
                <table>
                  <thead>
                    <tr>
                      {r.columns.map((c, k) => (
                        <th key={k}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {r.values.map((row, k) => (
                      <tr key={k}>
                        {row.map((v, m) => (
                          <td key={m}>{v === null ? "NULL" : String(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          ) : (
            <p>Statement executed. Run a SELECT to inspect your data.</p>
          ))}
      </section>
    </>
  );
}
