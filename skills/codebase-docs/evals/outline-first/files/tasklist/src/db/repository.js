/*
 * Data access. Keeps the tables of schema.sql in memory for now (rows are lost
 * on restart); every query the app runs is one function here.
 */
const users = [];
const sessions = new Map();
const tasks = [];

export function insertUser({ email, passwordHash }) {
  const user = { id: users.length + 1, email, passwordHash, createdAt: new Date().toISOString() };
  users.push(user);
  return user;
}
export const findUserByEmail = (email) => users.find((u) => u.email === email) ?? null;
export const allUsers = () => [...users];

export const saveSession = (token, userId) => sessions.set(token, userId);
export function findSession(token) {
  const userId = sessions.get(token);
  return userId ? users.find((u) => u.id === userId) ?? null : null;
}

export function insertTask({ userId, title }) {
  const task = { id: tasks.length + 1, userId, title, createdAt: new Date().toISOString(), doneAt: null };
  tasks.push(task);
  return task;
}
export const findTask = (id) => tasks.find((t) => t.id === id) ?? null;
export const tasksOf = (userId) => tasks.filter((t) => t.userId === userId);
export function markDone(id) {
  const task = findTask(id);
  task.doneAt = new Date().toISOString();
  return task;
}
