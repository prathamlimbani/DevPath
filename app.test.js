import { closeDatabase } from "./server/db.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { lessons, tracks } from "./src/data.js";
import { tasks, seed } from "./src/tasks.js";
import sqlite from "sql.js";
import handler from "./api/app.js";

test("every chapter has unique choices and a complete lesson", () => {
  assert.equal(tracks.length, 13);
  assert.equal(lessons.length, 88);
  assert.equal(tasks.length, 12);
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length);
  for (const l of lessons) {
    assert.ok(
      [
        l.body,
        l.code,
        l.question,
        l.why,
        l.interview,
        l.response,
        ...l.options,
      ].every(Boolean),
    );
    assert.equal(new Set(l.options).size, 3);
    assert.ok(l.options.includes(l.right));
  }
});
test("all SQL examples and solutions run on a clean seed", async () => {
  const SQL = await sqlite();
  const sql = tracks.find((t) => t.id === "sql");
  assert.equal(sql.items.length, tasks.length);
  for (const l of sql.items)
    for (const statement of [l.code, tasks[l.i][1]]) {
      const db = new SQL.Database();
      db.exec(seed);
      db.exec(statement);
      db.close();
    }
});
test("student sessions, scoring, permissions and moderation", async (t) => {
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL;
  process.env.NODE_ENV = "test";
  process.env.TEST_DB = "1";
  process.env.ADMIN_ID = "mentor";
  process.env.ADMIN_PASSWORD = randomBytes(18).toString("hex");
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    server.close();
    await closeDatabase();
  });
  function client() {
    let cookie = "";
    return async (action, body = {}, status = 200) => {
      const res = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api/app",
        {
          method: "POST",
          headers: {
            "x-devpath": "1",
            "content-type": "application/json",
            cookie,
          },
          body: JSON.stringify({ action, ...body }),
        },
      );
      if (res.headers.has("set-cookie"))
        cookie = res.headers.get("set-cookie").split(";")[0];
      const data = await res.json();
      assert.equal(res.status, status, JSON.stringify(data));
      return data;
    };
  }
  const student = client(),
    admin = client();
  const login = {
    name: "student_1",
    password: randomBytes(12).toString("hex"),
  };
  await student("register", login);
  await student("register", login, 400);
  await student("users", {}, 403);
  await student("block", { name: login.name, block: true }, 403);
  const badJsonRes = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/app",
    {
      method: "POST",
      headers: { "x-devpath": "1", "content-type": "application/json" },
      body: "{bad-json",
    },
  );
  assert.equal(badJsonRes.status, 400);
  const l = lessons[0];
  assert.equal(
    (await student("quiz", { lesson: l.id, answer: "wrong" })).correct,
    false,
  );
  for (let i = 0; i < 2; i++)
    await student("quiz", { lesson: l.id, answer: l.right });
  assert.equal((await student("ranks"))[0].completed, 1);
  assert.deepEqual(
    (await student("bookmark", { lesson: l.id, saved: true })).bookmarks,
    [l.id],
  );
  await student("logout");
  await student("bookmark", { lesson: l.id, saved: true }, 403);
  await student("login", { ...login, password: "incorrectpass" }, 401);
  await student("login", login);
  const st = await student("state");
  assert.deepEqual(st.done, [l.id]);
  assert.deepEqual(st.bookmarks, [l.id]);
  assert.deepEqual(
    (await student("bookmark", { lesson: l.id, saved: false })).bookmarks,
    [],
  );
  await admin("admin", {
    name: "mentor",
    password: process.env.ADMIN_PASSWORD,
  });
  await admin("bookmark", { lesson: l.id, saved: true }, 403);
  assert.equal((await admin("users")).length, 1);
  await admin("block", { name: login.name, block: true });
  assert.equal((await student("state")).me, undefined);
  await student("login", login, 401);
  assert.equal((await admin("ranks")).length, 0);
  await admin("block", { name: login.name, block: false });
  await student("login", login);
});
