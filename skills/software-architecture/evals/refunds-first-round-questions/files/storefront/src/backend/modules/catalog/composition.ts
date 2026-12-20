import "server-only";
import { GetPricesUseCase } from "./application/get-prices.use-case";
import { PgProductRepository } from "./infrastructure/pg-product.repository";

export interface CatalogModule {
  prices: GetPricesUseCase;
}

let catalogModule: CatalogModule | undefined;

export function getCatalogModule(): CatalogModule {
  catalogModule ??= { prices: new GetPricesUseCase(new PgProductRepository()) };
  return catalogModule;
}
