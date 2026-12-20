export type OrderStatus =
  | "received"
  | "accepted"
  | "preparing"
  | "ready"
  | "served"
  | "rejected";

export type PaymentStatus = "demo_unpaid";

export type ActorRole = "customer" | "manager" | "kitchen";

export type DietaryType = "veg" | "non_veg";

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  address: string;
  phone: string;
  hours: string;
  coverImage: string;
}

export interface Table {
  id: string;
  code: string; // e.g. "T01"
  label: string; // e.g. "Table 01"
  seats: number;
  zone: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
  visible: boolean;
}

export interface MenuModifier {
  id: string;
  name: string;
  pricePaise: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  pricePaise: number;
  image: string;
  dietary: DietaryType;
  available: boolean;
  modifiers: MenuModifier[];
  popular?: boolean;
}

export interface OrderItemModifier {
  id: string;
  name: string;
  pricePaise: number;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPricePaise: number;
  quantity: number;
  modifiers: OrderItemModifier[];
  lineTotalPaise: number;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. "#TF-101"
  restaurantSlug: string;
  tableCode: string;
  tableLabel: string;
  customerName?: string;
  items: OrderItem[];
  subtotalPaise: number;
  totalPaise: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  specialInstructions?: string;
  rejectionReason?: string;
  clientRequestId: string;
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
  preparingAt?: string;
  readyAt?: string;
  servedAt?: string;
  rejectedAt?: string;
}

export interface TableFlowStore {
  version: number;
  revision: number;
  nextOrderSeq: number;
  restaurant: Restaurant;
  tables: Table[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
}

export interface CartEntry {
  key: string; // menuItemId + sorted modifier ids
  menuItemId: string;
  name: string;
  unitPricePaise: number;
  quantity: number;
  modifiers: OrderItemModifier[];
  notes?: string;
}
