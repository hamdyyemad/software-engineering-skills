import "server-only";
import { SendEmailUseCase } from "./application/send-email.use-case";
import { ResendEmailSender } from "./infrastructure/resend-email-sender";

export interface NotificationsModule {
  sendEmail: SendEmailUseCase;
}

let notificationsModule: NotificationsModule | undefined;

export function getNotificationsModule(): NotificationsModule {
  notificationsModule ??= { sendEmail: new SendEmailUseCase(new ResendEmailSender()) };
  return notificationsModule;
}
