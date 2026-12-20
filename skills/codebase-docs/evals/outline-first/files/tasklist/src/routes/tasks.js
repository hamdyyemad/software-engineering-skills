import { findTask, insertTask, markDone, tasksOf } from "../db/repository.js";

const MAX_TITLE = 120;
const MAX_OPEN_TASKS = 200;

export function listTasks(user) {
  return tasksOf(user.id);
}

export function createTask(user, { title }) {
  const clean = typeof title === "string" ? title.trim() : "";
  if (!clean) return { status: 400, body: { error: "Give the task a title." } };
  if (clean.length > MAX_TITLE) return { status: 400, body: { error: `Keep the title under ${MAX_TITLE} characters.` } };
  if (tasksOf(user.id).filter((t) => !t.doneAt).length >= MAX_OPEN_TASKS)
    return { status: 400, body: { error: `You have ${MAX_OPEN_TASKS} open tasks. Finish some first.` } };
  return { status: 201, body: insertTask({ userId: user.id, title: clean }) };
}

export function completeTask(user, id) {
  const task = findTask(id);
  if (!task || task.userId !== user.id) return { status: 404, body: { error: "No such task." } };
  if (task.doneAt) return { status: 200, body: task };
  return { status: 200, body: markDone(id) };
}
