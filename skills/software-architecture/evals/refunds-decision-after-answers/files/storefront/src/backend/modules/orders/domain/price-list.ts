/** Port owned by orders; answered in composition.ts by the catalog module. */
export interface PriceList {
  pricesFor(productIds: string[]): Promise<Record<string, number>>;
}
