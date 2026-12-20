import { withMiddlewares } from "@/backend/shared/http/with-middlewares";
import { getOrdersModule } from "@/backend/modules/orders";
import { placeOrderSchema } from "@/backend/modules/orders/validation/place-order-schema";

export const POST = withMiddlewares(
  { label: "orders.place", auth: "required", body: placeOrderSchema },
  async ({ user, body }) => getOrdersModule().place.execute(user.id, body),
);
