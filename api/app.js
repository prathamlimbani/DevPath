import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { query as q } from "../server/db.js";
import { lessons } from "../src/data.js";
const digest = (s) => createHash("sha256").update(s).digest("hex");
const key = (p, s) =>
  promisify(scrypt)(p, s, 64, { N: 32768, r: 8, p: 3, maxmem: 67108864 });
const same = (a, b) =>
  timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));
const ranking = `SELECT u.name,count(w.lesson)::int AS completed,u.blocked FROM dp_users u LEFT JOIN dp_wins w USING(name)`;
export default async function app(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  function send(value, status = 200) {
    res.statusCode = status;
    res.end(JSON.stringify(value));
  }
  const fail = (error, status = 400) => send({ error }, status);
  try {
    if (
      req.method !== "POST" ||
      req.headers["x-devpath"] !== "1" ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return fail("Invalid request", 403);
    let b = req.body;
    if (!b) {
      let raw = "";
      for await (let chunk of req) {
        raw += chunk;
        if (raw.length > 4096) return fail("Too large");
      }
      try {
        b = JSON.parse(raw);
      } catch {
        return fail("Invalid JSON payload");
      }
    }
    if (!b || typeof b !== "object") return fail("Invalid request");
    const { action, password: p, lesson, answer } = b;
    const name = String(b.name || "")
      .trim()
      .toLowerCase();
    const token = digest(
      req.headers.cookie?.match(/(?:^|; *)dp=([a-f0-9]{64})/)?.[1] || "",
    );
    const cookie = (t, age) =>
      res.setHeader(
        "Set-Cookie",
        `dp=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${process.env.VERCEL ? "; Secure" : ""}`,
      );
    const adminId = (process.env.ADMIN_ID || "mentor").toLowerCase();
    const adminPass = process.env.ADMIN_PASSWORD;
    if (["login", "register", "admin"].includes(action)) {
      if (
        !/^[a-z0-9_]{3,24}$/.test(name) ||
        typeof p !== "string" ||
        p.length < 10 ||
        p.length > 128
      )
        return fail(
          "Use 3–24 letters, digits or underscores and a password of 10–128 characters.",
        );
      const rawIp = process.env.VERCEL
        ? req.headers["x-vercel-forwarded-for"] ||
          req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
          req.socket?.remoteAddress ||
          "unknown"
        : req.socket?.remoteAddress || "unknown";
      const ip = digest(String(rawIp));
      await q("DELETE FROM dp_limits WHERE until_at<=now()");
      const [limit] = await q(
        "INSERT INTO dp_limits(ip,attempts,until_at) VALUES($1,1,now()+interval '10 minutes') ON CONFLICT(ip) DO UPDATE SET attempts=dp_limits.attempts+1 RETURNING attempts",
        ip,
      );
      if (limit.attempts > 30)
        return fail("Too many attempts. Try again in ten minutes.", 429);
      const admin = action === "admin";
      if (admin) {
        if (!adminPass || adminPass.length < 14)
          return fail(
            "Set ADMIN_PASSWORD to at least 14 characters on the server.",
          );
        if (!same(p, adminPass) || name !== adminId)
          return fail("Invalid credentials.", 401);
      } else if (action === "register") {
        const salt = randomBytes(16).toString("hex");
        if (
          name === adminId ||
          !(
            await q(
              "INSERT INTO dp_users(name,hash) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING name",
              name,
              salt + ":" + (await key(p, salt)).toString("hex"),
            )
          ).length
        )
          return fail("This user ID is taken.");
      } else {
        const [user] = await q("SELECT * FROM dp_users WHERE name=$1", name);
        const [salt, hash] = (user?.hash || "unknown:").split(":");
        if (!same((await key(p, salt)).toString("hex"), hash) || user?.blocked)
          return fail("Invalid credentials or account suspended.", 401);
      }
      const t = randomBytes(32).toString("hex");
      await q(
        "DELETE FROM dp_sessions WHERE expires<=now() OR token=$1",
        token,
      );
      await q(
        "INSERT INTO dp_sessions(token,name,admin,expires) VALUES($1,$2,$3,now()+interval '7 days')",
        digest(t),
        name,
        admin,
      );
      cookie(t, 604800);
      return send({ ok: true });
    }
    if (action === "logout") {
      await q("DELETE FROM dp_sessions WHERE token=$1", token);
      cookie("", 0);
      return send({});
    }
    const [me] = await q(
      "SELECT s.name,s.admin FROM dp_sessions s LEFT JOIN dp_users u ON u.name=s.name WHERE token=$1 AND expires>now() AND (admin OR u.blocked=false)",
      token,
    );
    if (action === "state")
      return send({
        me,
        done:
          me && !me.admin
            ? (
                await q("SELECT lesson FROM dp_wins WHERE name=$1", me.name)
              ).map((x) => x.lesson)
            : [],
        bookmarks:
          me && !me.admin
            ? (
                await q(
                  "SELECT lesson FROM dp_bookmarks WHERE name=$1 ORDER BY created",
                  me.name,
                )
              ).map((x) => x.lesson)
            : [],
      });
    if (action === "ranks")
      return send(
        await q(
          ranking +
            " WHERE NOT u.blocked GROUP BY u.name ORDER BY completed DESC,u.name",
        ),
      );
    if (action === "users" && me?.admin)
      return send(
        await q(ranking + " GROUP BY u.name ORDER BY u.created DESC"),
      );
    if (action === "block" && me?.admin) {
      await q("UPDATE dp_users SET blocked=$2 WHERE name=$1", name, !!b.block);
      await q("DELETE FROM dp_sessions WHERE name=$1 AND NOT admin", name);
      return send({});
    }
    if (action === "bookmark" && me && !me.admin) {
      const l = lessons.find((x) => x.id === lesson);
      if (!l) return fail("Unknown chapter");
      if (b.saved)
        await q(
          "INSERT INTO dp_bookmarks(name,lesson) VALUES($1,$2) ON CONFLICT DO NOTHING",
          me.name,
          lesson,
        );
      else
        await q(
          "DELETE FROM dp_bookmarks WHERE name=$1 AND lesson=$2",
          me.name,
          lesson,
        );
      return send({
        bookmarks: (
          await q(
            "SELECT lesson FROM dp_bookmarks WHERE name=$1 ORDER BY created",
            me.name,
          )
        ).map((x) => x.lesson),
      });
    }
    if (action === "quiz" && me && !me.admin) {
      const l = lessons.find((x) => x.id === lesson);
      if (!l) return fail("Unknown chapter");
      const correct = l.right === answer;
      if (correct)
        await q(
          "INSERT INTO dp_wins(name,lesson) VALUES($1,$2) ON CONFLICT DO NOTHING",
          me.name,
          lesson,
        );
      return send({ correct });
    }
    return fail("Sign in with the correct account to continue.", 403);
  } catch (e) {
    console.error(e.code || e.message);
    fail("Server unavailable. Check the database configuration.", 500);
  }
}
