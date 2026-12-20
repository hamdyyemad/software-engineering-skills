import { hashPassword, startSession } from "../auth.js";
import { findUserByEmail, insertUser } from "../db/repository.js";

const MIN_PASSWORD = 8;

export async function signUp({ email, password }) {
  if (typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { status: 400, body: { error: "Enter a valid email address." } };
  if (typeof password !== "string" || password.length < MIN_PASSWORD)
    return { status: 400, body: { error: `Use at least ${MIN_PASSWORD} characters for your password.` } };
  const normalized = email.trim().toLowerCase();
  if (findUserByEmail(normalized)) return { status: 409, body: { error: "That email is already registered." } };
  const user = insertUser({ email: normalized, passwordHash: hashPassword(password) });
  return { status: 201, body: { token: startSession(user.id) } };
}
