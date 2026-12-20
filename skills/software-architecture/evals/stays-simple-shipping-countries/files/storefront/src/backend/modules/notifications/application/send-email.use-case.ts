import type { EmailMessage, EmailSender } from "../domain/email";

export class SendEmailUseCase {
  constructor(private readonly sender: EmailSender) {}

  execute(message: EmailMessage): Promise<void> {
    return this.sender.send(message);
  }
}
