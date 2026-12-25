export type PreorderStatus = "pending" | "approved" | "declined";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface Preorder {
  id: string;
  created_at: string;
  updated_at: string;
  customer_name: string;
  customer_email: string | null;
  phone: string | null;
  product_name: string;
  variant: string | null;
  quantity: number;
  unit_price: number;
  amount: number;
  currency: string;
  payment_id: string | null;
  payment_status: PaymentStatus;
  status: PreorderStatus;
  admin_note: string | null;
  decided_at: string | null;
  decided_by: string | null;
}

export type Action = "approve" | "decline";
