/** Sends one email through the mail provider's HTTP API. */
export async function sendEmail({ to, subject, text }) {
  const res = await fetch("https://api.mailprovider.example/v1/send", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.MAIL_API_KEY}` },
    body: JSON.stringify({ from: "digest@tasklist.example", to, subject, text }),
  });
  if (!res.ok) throw new Error(`mail provider answered ${res.status}`);
}
