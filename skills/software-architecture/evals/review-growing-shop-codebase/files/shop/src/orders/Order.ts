export class Order {
  public id!: string;
  public status!: "NEW" | "PAID" | "CANCELLED";
  public total!: number;
  public customerTier!: "REGULAR" | "GOLD" | "PLATINUM";
  public couponCode?: string;
}
