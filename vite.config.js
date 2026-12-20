import { loadEnv, defineConfig } from "vite";
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
  return {
    optimizeDeps: { include: ["sql.js"] },
    plugins: [
      {
        name: "local-api",
        configureServer(server) {
          server.middlewares.use("/api/app", async (req, res, next) => {
            try {
              await (await import("./api/app.js")).default(req, res);
            } catch (e) {
              next(e);
            }
          });
        },
      },
    ],
    server: {
      fs: {
        deny: [
          "**/.env*",
          "**/.local-db/**",
          "**/.git/**",
          "**/server/**",
          "**/api/**",
          "**/*.{crt,pem}",
        ],
      },
    },
  };
});
