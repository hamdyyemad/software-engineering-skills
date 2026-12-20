import type { NextRequest } from "next/server";
import type { ZodType } from "zod";
import { withErrorHandler, withAuthentication, withValidation } from "./middlewares";

export interface RouteOptions<B, Q> {
  label: string;
  auth: "required" | "optional" | "none";
  body?: ZodType<B>;
  query?: ZodType<Q>;
}

/** Wraps a handler in: error handler → authentication → validation. Routes contain no try/catch or auth checks. */
export function withMiddlewares<B, Q, R>(
  options: RouteOptions<B, Q>,
  handler: (ctx: { user: { id: string; role: "customer" | "support" | "admin" }; body: B; query: Q; params: Record<string, string> }) => Promise<R>,
) {
  return (request: NextRequest, context: { params: Promise<Record<string, string>> }) =>
    withErrorHandler(options.label, () =>
      withAuthentication(options.auth, request, (user) =>
        withValidation(options, request, context, (input) => handler({ user, ...input })),
      ),
    );
}
