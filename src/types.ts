export interface Product {
  id?: string;
  name: string;
  category: string;
  stock: number;
  buyingPrice: number;
  sellingPrice: number;
  discountOffer: number; // TK discount
  imageUrl: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string; // Alphanumeric Order ID, e.g. HB-16284482
  timestamp: any; // Firestore Timestamp
  customerName: string;
  address: string;
  mobileNumber: string;
  paymentMethod: "Cash on Delivery" | "Bkash" | "Nagad";
  deliveryCharge: number; // 80 or 120
  items: {
    productId: string;
    name: string;
    category: string;
    price: number; // calculated as sellingPrice - discountOffer
    quantity: number;
  }[];
  totalAmount: number;
  status: "Order Confirmed" | "Packing Done" | "Hand over to Courier Agent" | "Delivery Done";
}

export interface Member {
  id: string; // Saved using mobileNumber as the ID
  customerName: string;
  mobileNumber: string;
  address: string;
  lastOrderAt: any;
}

export interface ChatMessage {
  id?: string;
  userName: string;
  message: string;
  timestamp: any;
  isAdmin?: boolean;
}

export interface HomeAdvertisement {
  id?: string;
  text: string;
  imageUrl: string;
  discountFlag: string;
  active: boolean;
}
