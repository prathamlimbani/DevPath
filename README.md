# DevPath

A self-study website for software interviews. React and Vite serve the interface. A Node function handles accounts, permissions and rankings. PostgreSQL stores shared data. SQL exercises run inside a separate SQLite worker in each browser.

## Run on Windows

Install Node.js 24 and Git. Extract this archive and open PowerShell in the directory containing package.json.

```powershell
npm ci
Copy-Item .env.example .env.local
notepad .env.local
```

Set ADMIN_ID to a lowercase ID of 3–24 letters, numbers or underscores. Set ADMIN_PASSWORD to a private password of at least 14 characters. Use a password manager. Leave DATABASE_URL blank to keep local records in .local-db with PGlite. Save the file and run the following command.

```powershell
npm run dev
```

Open the local URL printed in the terminal. The embedded database may take a few seconds on first use. Keep this development server local. Stop it with Ctrl+C before starting another instance. Restart it after changing secrets.

- Get started creates a student account. User IDs are case insensitive and publicly visible on the leaderboard. Student passwords are 10–128 characters.
- Admin sign in is in the sidebar or at /#admin. Use the server-configured ID and password. There is no public admin registration or default admin password.
- Sign in as a student to save progress. A correct answer earns 10 XP once per chapter. Guest attempts, SQL challenges and projects earn no XP. Bookmarks and the last path are browser-local. A suspended student loses active sessions and is hidden from rankings until restored.
- SQL Lab supports real SQLite statements. Run SQL uses the current session. Check solution starts with clean tables and compares returned values in order and the resulting database against a reference on the sample data. Run a SELECT to inspect data after a write. Reset DB, switching exercises or leaving the lab discards edits. Output is limited to 150 displayed rows per result. Very large statements can consume browser memory. There is a six-second worker timeout.
- Java, Python and C examples are for reading and local practice. Some snippets assume an enclosing function, class or imports. The site only executes SQL. Interview answers and projects are for self-assessment.

## Push to GitHub

Create an empty repository on GitHub. Replace YOUR_USERNAME in the commands below. Keep the project files at the repository root. Confirm that git status excludes .env.local, .local-db and node_modules.

```powershell
git init
git add .
git status
git commit -m "Add DevPath learning platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/devpath.git
git push -u origin main
```

## Deploy on Vercel

1. Create an empty PostgreSQL database, for example through [Neon](https://neon.com/). Copy the pooled connection string with its TLS options. Use a dedicated database or schema. The database user needs table creation and read/write privileges. Keep these tables out of public data APIs.
2. Import the GitHub repository at [Vercel](https://vercel.com/new). Choose Vite, the root containing package.json, Node 24.x, npm run build and dist. Import the whole source tree so Vercel can deploy api/app.js as a function.
3. Add the following server environment variables before deploying. Do not prefix them with VITE_ or put them in Git. Use separate database credentials for previews if enabling them.

| Variable | Value |
| --- | --- |
| DATABASE_URL | Complete pooled PostgreSQL URL from your database provider |
| ADMIN_ID | Your reserved lowercase administrator ID, such as mentor |
| ADMIN_PASSWORD | Your unique private password, at least 14 characters |

4. Deploy. The first API call creates dp_users, dp_sessions, dp_wins and dp_limits. Local accounts do not transfer automatically. Redeploy after changing environment variables.
5. Smoke test with a new student. Pass one quiz twice and verify the leaderboard shows 10 XP. Sign out and back in. Check the SQL exercise, then sign in at /#admin and test suspension and restoration.

If the server reports an error, inspect the function logs, DATABASE_URL, TLS parameters and table permissions. A static host serving just dist cannot handle accounts. Use npm run dev for full local functionality.

## Maintenance

- npm test runs the chapter checks, SQL examples and reference solutions, plus an HTTP integration test with an isolated in-memory database. npm run build creates the frontend bundle.
- src/data.js holds 12 paths, 76 lessons and project briefs. Each pipe-delimited lesson contains a title, explanation, example using ~ for newlines, quiz question, correct choice, two distractors, rationale, interview prompt and model answer. Keep existing chapter positions stable because progress IDs use the path and chapter index.
- src/tasks.js defines the SQL seed and exercises. src/sql.worker.js runs the independent training database. server/db.js initializes shared storage. api/app.js contains session handling, scoring and moderation.
- Sessions expire after seven days. To revoke all admin sessions after changing credentials, execute DELETE FROM dp_sessions WHERE admin = true; in your hosted database console. There is no email collection or automated password recovery. Configure backups and a user support process before opening public registration.
- The leaderboard is for self-study. The browser contains lesson answers and practice solutions. This is unsuitable for proctored exams. Before a public launch, review privacy, accessibility and abuse controls and test with expected traffic. Authentication limits are shared by IP, including shared campus networks.

## Further reading and credits

Original short lessons link to further reading in each path. The SQL lab uses [sql.js](https://sql.js.org/) and [SQLite syntax](https://www.sqlite.org/lang.html).

- [Python tutorial](https://docs.python.org/3/tutorial/) · [Java](https://dev.java/learn/) · [OOP](https://dev.java/learn/oop/) · [C](https://en.cppreference.com/w/c/language.html)
- [pandas tutorials](https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html) · [Tableau calculations](https://help.tableau.com/current/pro/desktop/en-us/calculations_calculatedfields_lod.htm) · [PostgreSQL](https://www.postgresql.org/docs/current/tutorial.html)
- [OpenDSA](https://opendsa-server.cs.vt.edu/ODSA/Books/Everything/html/) · [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/) · [AWS cloud fundamentals](https://aws.amazon.com/what-is-cloud-computing/)
- [MDN HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP) · [Pro Git](https://git-scm.com/book/en/v2) · [Vercel Vite guide](https://vercel.com/docs/frameworks/frontend/vite)
- Interface assets use Lucide, Simple Icons, Inter and Space Grotesk. Respective marks belong to their owners. Font and package licenses are included in the installed dependencies.
