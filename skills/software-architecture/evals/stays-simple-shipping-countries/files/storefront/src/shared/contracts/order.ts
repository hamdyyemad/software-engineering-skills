/** Response shapes shared by the frontend and the API. */
export interface OrderContract {
  id: string;
  status: "pending" | "paid" | "shipped" | "cancelled";
  totalCents: number;
  createdAt: string;
}
