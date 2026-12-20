import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import { findSession, saveSession } from "./db/repository.js";

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

export function passwordMatches(password, stored) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(Buffer.from(hash, "hex"), scryptSync(password, salt, 32));
}

/** A new session token for the user. Tokens never expire. */
export function startSession(userId) {
  const token = randomBytes(24).toString("hex");
  saveSession(token, userId);
  return token;
}

/** The signed-in user, from "Authorization: Bearer <token>", or null. */
export function userFromRequest(req) {
  const match = /^Bearer (\w+)$/.exec(req.headers.authorization ?? "");
  return match ? findSession(match[1]) : null;
}
