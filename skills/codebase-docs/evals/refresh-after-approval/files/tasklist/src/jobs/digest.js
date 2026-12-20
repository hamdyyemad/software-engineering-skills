import { allUsers, tasksOf } from "../db/repository.js";
import { sendEmail } from "../email.js";

/** The hour (server time, 0-23) the daily digest goes out. */
export const DIGEST_HOUR = 8;

/** One email per user with at least one open task; users with none get nothing. */
export async function sendDigest() {
  let sent = 0;
  for (const user of allUsers()) {
    const open = tasksOf(user.id).filter((t) => !t.doneAt);
    if (!open.length) continue;
    const lines = open.map((t) => `- ${t.title}`).join("\n");
    await sendEmail({ to: user.email, subject: `You have ${open.length} open task(s)`, text: lines });
    sent++;
  }
  return sent;
}

/** Checks once a minute and sends the digest once a day, at DIGEST_HOUR. */
export function scheduleDigest() {
  let lastDay = null;
  setInterval(() => {
    const now = new Date();
    const today = now.toDateString();
    if (now.getHours() === DIGEST_HOUR && lastDay !== today) {
      lastDay = today;
      sendDigest().catch((error) => console.error("digest failed:", error.message));
    }
  }, 60_000);
}
