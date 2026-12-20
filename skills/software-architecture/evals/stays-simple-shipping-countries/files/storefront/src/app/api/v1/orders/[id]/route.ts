import { withMiddlewares } from "@/backend/shared/http/with-middlewares";
import { getOrdersModule } from "@/backend/modules/orders";

export const GET = withMiddlewares(
  { label: "orders.get", auth: "required" },
  async ({ user, params }) => getOrdersModule().get.execute(user.id, params.id),
);
