import init from "sql.js";
import wasm from "sql.js/dist/sql-wasm.wasm?url";
import { seed, tasks } from "./tasks";
const ready = init({ locateFile: () => wasm });
let db;
const run = (d, s) => d.exec(s);
const values = (d, s) => run(d, s).at(-1)?.values || [];
function snapshot(d) {
  const tables = values(
    d,
    "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
  );
  return tables.map(([name]) => {
    const t = '"' + name.replaceAll('"', '""') + '"';
    return [
      name,
      values(d, "PRAGMA table_info(" + t + ")").map((r) => [
        r[1],
        r[2].toUpperCase(),
        ...r.slice(3),
      ]),
      values(d, "SELECT * FROM " + t + " ORDER BY 1"),
      values(d, "PRAGMA index_list(" + t + ")").map((r) => [
        r[1],
        values(d, 'PRAGMA index_info("' + r[1].replaceAll('"', '""') + '")'),
      ]),
    ];
  });
}
self.onmessage = async ({ data: { sql, i, check, reset } }) => {
  try {
    const SQL = await ready;
    function fresh() {
      const d = new SQL.Database();
      run(d, seed);
      return d;
    }
    if (!db || reset || check) {
      db?.close();
      db = fresh();
    }
    const result = run(db, sql);
    let passed;
    if (check) {
      const ref = fresh();
      const expected = values(ref, tasks[i][1]);
      const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      passed =
        eq(snapshot(db), snapshot(ref)) &&
        (!expected.length || eq(result.at(-1)?.values, expected));
      if (i === 10)
        passed =
          passed &&
          /begin[\s\S]*delete\s+from\s+students[\s\S]*rollback/i.test(sql) &&
          db.getRowsModified() === 4;
      ref.close();
    }
    postMessage({
      passed,
      result: result.map((r) => ({
        ...r,
        values: r.values.slice(0, 150),
        total: r.values.length,
      })),
      changes: db.getRowsModified(),
      schema: snapshot(db).map(([n, c]) => [n, c.map((r) => r[0])]),
    });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
