export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  image: string;
  images?: string[];
  description: string;
  gsm?: string;
  fabric?: string;
  colors: string[];
  marketingText?: string;
  whyBest?: string;
  whybest?: string;
  stock?: number;
  isNewArrival?: boolean;
  is_new_arrival?: boolean;
  isMagical?: boolean;
  is_magical?: boolean;
}

export interface CartItem extends Product {
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface Order {
  id: string;
  date: string;
  items: CartItem[];
  total: number;
  status: "Pending" | "Approved" | "Ready to Pack" | "On the Way" | "Delivered" | "Rejected";
  paymentMethod: string;
  payment_method?: string;
  address: string;
  billingAddress: string;
  billing_address?: string;
  trxId?: string;
  trx_id?: string;
  payment_confirmed?: boolean;
  location?: "Inside Dhaka" | "Outside Dhaka" | "Cumilla";
  created_at?: string;
  admin_note?: string;
}

export interface User {
  name: string;
  email: string;
  phone: string;
  address: string;
  password?: string;
  securityQuestion?: string;
  securityAnswer?: string;
  dob?: string;
  avatar?: string;
  role?: "Customer" | "Admin" | "Manager" | "Editor";
  orders: Order[];
}

export interface Invoice {
  id: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  items: any[];
  total: number;
  paymentMethod: string;
  createdAt: string;
  isReadByCustomer?: boolean;
}
