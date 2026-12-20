export type EmailTemplate = "order-confirmed" | "order-shipped" | "welcome";

export interface EmailMessage {
  to: string;
  template: EmailTemplate;
  data: Record<string, string>;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}
