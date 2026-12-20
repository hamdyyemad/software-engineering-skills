// Run with: npm run check
import { strict as assert } from "node:assert";

import { createTask } from "../src/routes/tasks.js";

const user = { id: 1 };
assert.equal(createTask(user, { title: "" }).status, 400);
assert.equal(createTask(user, { title: "x".repeat(121) }).status, 400);
assert.equal(createTask(user, { title: "Buy milk" }).status, 201);
console.log("tasks: ok");
