import type { PgProductRepository } from "../infrastructure/pg-product.repository";

export class GetPricesUseCase {
  constructor(private readonly products: PgProductRepository) {}

  execute(productIds: string[]): Promise<Record<string, number>> {
    return this.products.pricesFor(productIds);
  }
}
