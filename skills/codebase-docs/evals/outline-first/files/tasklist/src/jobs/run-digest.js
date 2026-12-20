import { sendDigest } from "./digest.js";

const sent = await sendDigest();
console.log(`digest sent to ${sent} user(s)`);
