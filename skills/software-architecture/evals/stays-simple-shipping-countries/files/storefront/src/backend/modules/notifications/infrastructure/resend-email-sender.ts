import { Resend } from "resend";
import type { EmailMessage, EmailSender } from "../domain/email";

const resend = new Resend(process.env.RESEND_API_KEY);

export class ResendEmailSender implements EmailSender {
  async send(message: EmailMessage): Promise<void> {
    await resend.emails.send({
      from: "orders@storefront.example",
      to: message.to,
      subject: message.template,
      html: `<p>${message.template}</p>`,
    });
  }
}
