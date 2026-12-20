import "server-only";
import { getCatalogModule } from "@/backend/modules/catalog";
import { getNotificationsModule } from "@/backend/modules/notifications";
import { PlaceOrderUseCase } from "./application/place-order.use-case";
import { GetOrderUseCase } from "./application/get-order.use-case";
import type { PriceList } from "./domain/price-list";
import type { OrderMailer } from "./domain/order-mailer";
import { PgOrderRepository } from "./infrastructure/pg-order.repository";
import { StripePaymentGateway } from "./infrastructure/stripe-payment-gateway";

export interface OrdersModule {
  place: PlaceOrderUseCase;
  get: GetOrderUseCase;
}

const VERSION = 3;
const cache = globalThis as unknown as { ordersModule?: OrdersModule; ordersModuleVersion?: number };

export function getOrdersModule(): OrdersModule {
  if (!cache.ordersModule || cache.ordersModuleVersion !== VERSION) {
    const repository = new PgOrderRepository();
    const catalog = getCatalogModule();
    const prices: PriceList = { pricesFor: (ids) => catalog.prices.execute(ids) };
    const notifications = getNotificationsModule();
    const mailer: OrderMailer = {
      orderConfirmed: (to, orderId) =>
        notifications.sendEmail.execute({ to, template: "order-confirmed", data: { orderId } }),
    };
    cache.ordersModule = {
      place: new PlaceOrderUseCase(repository, prices, new StripePaymentGateway(), mailer),
      get: new GetOrderUseCase(repository),
    };
    cache.ordersModuleVersion = VERSION;
  }
  return cache.ordersModule;
}
