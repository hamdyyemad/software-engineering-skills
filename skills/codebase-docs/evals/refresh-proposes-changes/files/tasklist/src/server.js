import { createServer } from "node:http";

import { signUp } from "./routes/signup.js";
import { completeTask, createTask, listTasks } from "./routes/tasks.js";
import { userFromRequest } from "./auth.js";
import { scheduleDigest } from "./jobs/digest.js";

const PORT = Number(process.env.PORT ?? 3000);

async function readJson(req) {
  let body = "";
  for await (const chunk of req) body += chunk;
  return body ? JSON.parse(body) : {};
}

function send(res, status, data) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "POST" && url.pathname === "/signup") {
      const { status, body } = await signUp(await readJson(req));
      return send(res, status, body);
    }
    const user = userFromRequest(req);
    if (!user) return send(res, 401, { error: "Sign in first." });
    if (req.method === "GET" && url.pathname === "/tasks") return send(res, 200, listTasks(user));
    if (req.method === "POST" && url.pathname === "/tasks") {
      const { status, body } = createTask(user, await readJson(req));
      return send(res, status, body);
    }
    const done = url.pathname.match(/^\/tasks\/(\d+)\/complete$/);
    if (req.method === "POST" && done) {
      const { status, body } = completeTask(user, Number(done[1]));
      return send(res, status, body);
    }
    send(res, 404, { error: "Not found." });
  } catch (error) {
    console.error(error);
    send(res, 500, { error: "Something went wrong." });
  }
});

server.listen(PORT, () => console.log(`tasklist on http://localhost:${PORT}`));
scheduleDigest();
