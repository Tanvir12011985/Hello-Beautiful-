import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { db, auth } from './config';
import { Product, Order, Member, ChatMessage, HomeAdvertisement } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ===================================
// PRODUCTS SERVICES
// ===================================

const PRODUCTS_LIMIT = 'products';

export async function getProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, PRODUCTS_LIMIT));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_LIMIT);
    return [];
  }
}

export function listenToProducts(onProductsUpdate: (products: Product[]) => void) {
  const q = query(collection(db, PRODUCTS_LIMIT));
  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    onProductsUpdate(products);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_LIMIT);
  });
}

export async function createProduct(product: Omit<Product, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, PRODUCTS_LIMIT), product);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, PRODUCTS_LIMIT);
    return '';
  }
}

export async function updateProduct(id: string, product: Partial<Product>): Promise<void> {
  try {
    const ref = doc(db, PRODUCTS_LIMIT, id);
    await updateDoc(ref, product);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PRODUCTS_LIMIT}/${id}`);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  try {
    const ref = doc(db, PRODUCTS_LIMIT, id);
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${PRODUCTS_LIMIT}/${id}`);
  }
}

// ===================================
// ORDERS & MEMBERS SERVICES
// ===================================

const ORDERS_LIMIT = 'orders';
const MEMBERS_LIMIT = 'members';

export async function getOrderById(id: string): Promise<Order | null> {
  try {
    const ref = doc(db, ORDERS_LIMIT, id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as Order;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${ORDERS_LIMIT}/${id}`);
    return null;
  }
}

export async function getAllOrders(): Promise<Order[]> {
  try {
    const q = query(collection(db, ORDERS_LIMIT), orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Order));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_LIMIT);
    return [];
  }
}

export async function updateOrderStatus(id: string, status: Order['status']): Promise<void> {
  try {
    const ref = doc(db, ORDERS_LIMIT, id);
    await updateDoc(ref, { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_LIMIT}/${id}`);
  }
}

// Place Order and simultaneously save/update Member & subtract stocks!
export async function placeOrder(orderData: Omit<Order, 'timestamp'>): Promise<string> {
  const path = `${ORDERS_LIMIT}/${orderData.id}`;
  try {
    // 1. Create order document with server side timestamp
    await setDoc(doc(db, ORDERS_LIMIT, orderData.id), {
      ...orderData,
      timestamp: serverTimestamp()
    });

    // 2. Save/Update user in members list (deduplicated by mobileNumber)
    await setDoc(doc(db, MEMBERS_LIMIT, orderData.mobileNumber), {
      id: orderData.mobileNumber,
      customerName: orderData.customerName,
      mobileNumber: orderData.mobileNumber,
      address: orderData.address,
      lastOrderAt: serverTimestamp()
    });

    // 3. Deduct product items stock (transactional or simple increment)
    for (const item of orderData.items) {
      try {
        const productRef = doc(db, PRODUCTS_LIMIT, item.productId);
        await updateDoc(productRef, {
          stock: increment(-item.quantity)
        });
      } catch (err) {
        console.error("Failed to update stock for product:", item.productId, err);
      }
    }

    return orderData.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function getMembers(): Promise<Member[]> {
  try {
    const snapshot = await getDocs(collection(db, MEMBERS_LIMIT));
    return snapshot.docs.map(d => d.data() as Member);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MEMBERS_LIMIT);
    return [];
  }
}

// ===================================
// HOME ADVERTISEMENTS SERVICES
// ===================================

const ADS_LIMIT = 'home_advertisements';

export async function getHomeAdvertisements(): Promise<HomeAdvertisement[]> {
  try {
    const snapshot = await getDocs(collection(db, ADS_LIMIT));
    const ads = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as HomeAdvertisement));
    return ads;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADS_LIMIT);
    return [];
  }
}

export async function setHomeAdvertisement(id: string, ad: Omit<HomeAdvertisement, 'id'>): Promise<void> {
  try {
    await setDoc(doc(db, ADS_LIMIT, id), ad);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ADS_LIMIT}/${id}`);
  }
}

// ===================================
// LIVE CHAT SERVICES
// ===================================

const CHATS_LIMIT = 'chats';

export function listenToChats(onChatsUpdate: (chats: ChatMessage[]) => void) {
  const q = query(collection(db, CHATS_LIMIT), orderBy('timestamp', 'asc'));
  return onSnapshot(q, (snapshot) => {
    const chats = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ChatMessage));
    onChatsUpdate(chats);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, CHATS_LIMIT);
  });
}

export async function sendChatMessage(msg: Omit<ChatMessage, 'timestamp'>): Promise<void> {
  try {
    await addDoc(collection(db, CHATS_LIMIT), {
      ...msg,
      timestamp: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, CHATS_LIMIT);
  }
}

// ===================================
// AUTO SEEDING FOR EMPTY DATABASE
// ===================================
export async function seedDefaultData() {
  try {
    const existingProducts = await getProducts();
    if (existingProducts.length === 0) {
      console.log("Database is empty, seeding cosmetics products...");
      const dummyProducts: Omit<Product, 'id'>[] = [
        {
          name: "Organic Rose Water Toner",
          category: "Face Care",
          stock: 25,
          buyingPrice: 1200,
          sellingPrice: 1800,
          discountOffer: 200, // selling for 1600 TK
          imageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Hyaluronic Acid Glow Dew",
          category: "Face Care",
          stock: 12,
          buyingPrice: 1500,
          sellingPrice: 2400,
          discountOffer: 400, // selling for 2000 TK
          imageUrl: "https://images.unsplash.com/photo-1608248597481-496100c80836?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Brightening Vitamin C Gel",
          category: "Face Care",
          stock: 6, // Low stock limit (< 10)
          buyingPrice: 1800,
          sellingPrice: 2800,
          discountOffer: 0, // selling for 2800 TK
          imageUrl: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Almond Nourish Body Butter",
          category: "Body Care",
          stock: 8, // Low stock limit (< 10)
          buyingPrice: 1100,
          sellingPrice: 1950,
          discountOffer: 150, // selling for 1800 TK
          imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Coconut Silk Body Repair Lotion",
          category: "Body Care",
          stock: 30,
          buyingPrice: 700,
          sellingPrice: 1200,
          discountOffer: 0,
          imageUrl: "https://images.unsplash.com/photo-1556229174-5e42a09e45af?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Retinol Bright Awake Eye Gel",
          category: "Eye Care",
          stock: 15,
          buyingPrice: 1600,
          sellingPrice: 2600,
          discountOffer: 300, // selling for 2300 TK
          imageUrl: "https://images.unsplash.com/photo-1501250936900-d43cae01e2cc?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Precision Stroke Gel Eyeliner",
          category: "Eye Care",
          stock: 4, // Low stock limit (< 10)
          buyingPrice: 500,
          sellingPrice: 950,
          discountOffer: 100, // selling for 850 TK
          imageUrl: "https://images.unsplash.com/photo-1631214502598-be481ff738f6?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Bold Velvet Liquid Lipstick",
          category: "Makeover",
          stock: 18,
          buyingPrice: 800,
          sellingPrice: 1400,
          discountOffer: 200, // selling for 1200 TK
          imageUrl: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&q=80&w=400"
        },
        {
          name: "Hydrating Matte Setting Powder",
          category: "Makeover",
          stock: 3, // Low stock limit (< 10)
          buyingPrice: 900,
          sellingPrice: 1700,
          discountOffer: 0,
          imageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400"
        }
      ];

      for (const prod of dummyProducts) {
        await createProduct(prod);
      }
    }

    const existingAds = await getHomeAdvertisements();
    if (existingAds.length === 0) {
      console.log("Seeding promotional advertisements for Home Banner...");
      const dummyAds: Omit<HomeAdvertisement, 'id'>[] = [
        {
          text: "Hello Beautiful Launch Special: Flat 200 TK off Hydrating Face Care range! Use on your checkout cart products.",
          imageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=1200",
          discountFlag: "BEAUTY200",
          active: true
        },
        {
          text: "Flawless Eyes: Save up to 300 TK on selected Eye Gel & Eyeliner combos.",
          imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&q=80&w=1200",
          discountFlag: "EYELOVE",
          active: true
        },
        {
          text: "Luminous Body Glow: Treat your skin to our Almond Body Butter.",
          imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=1200",
          discountFlag: "GLOWBODY",
          active: true
        }
      ];

      for (let i = 0; i < dummyAds.length; i++) {
        await setHomeAdvertisement(`ad_${i+1}`, dummyAds[i]);
      }
    }
  } catch (error) {
    console.error("Self-seeding database failed:", error);
  }
}
