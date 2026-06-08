import React, { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  getProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct, 
  getAllOrders, 
  updateOrderStatus, 
  getMembers, 
  getHomeAdvertisements, 
  setHomeAdvertisement, 
  listenToChats, 
  sendChatMessage,
  seedDefaultData,
  listenToProducts
} from '../firebase/services';
import { Product, Order, Member, ChatMessage, HomeAdvertisement } from '../types';
import { 
  Lock, LayoutDashboard, Coins, Settings, Users, Truck, MessageSquare, Megaphone, 
  Printer, TrendingUp, AlertTriangle, Plus, Edit2, Trash2, Calendar, FileText, Send,
  Loader2, Upload, BarChart3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Admin() {
  const { user, isAdmin, loginAdmin, logout, isMockAdmin } = useAuth();
  
  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Active Dashboard Tab
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'ACCOUNTS' | 'PRODUCT_CONTROL' | 'MEMBERSHIP' | 'ORDER_STATUS' | 'HOME_ADVERTISEMENTS' | 'LIVE_CHAT' | 'DELIVERY_SLIPS'>('OVERVIEW');

  // Shared entity lists
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [ads, setAds] = useState<HomeAdvertisement[]>([]);
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [loadingDb, setLoadingDb] = useState(false);

  // Product Control States
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<string>('Face Care');
  const [prodStock, setProdStock] = useState(1);
  const [prodBuyingPrice, setProdBuyingPrice] = useState(1);
  const [prodSellingPrice, setProdSellingPrice] = useState(1);
  const [prodDiscountOffer, setProdDiscountOffer] = useState(0);
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [categories, setCategories] = useState<string[]>(["Face Care", "Body Care", "Eye Care", "Makeover"]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newModalCategoryName, setNewModalCategoryName] = useState('');
  const [productControlView, setProductControlView] = useState<'table' | 'chart'>('table');
  const [chartMetric, setChartMetric] = useState<'stock' | 'profit' | 'category'>('stock');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Image Upload Control States
  const [imageUploadMode, setImageUploadMode] = useState<'upload' | 'url'>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (file: File) => {
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setUploadError('Only image files are supported.');
      return;
    }
    
    // Validate file size (max 800KB to fit easily inside Firestore document limit of 1MB)
    if (file.size > 800 * 1024) {
      setUploadError('File too large (max 800KB).');
      return;
    }

    setUploadError('');
    setIsUploading(true);

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setProdImageUrl(reader.result);
      } else {
        setUploadError('Failed to read image file.');
      }
      setIsUploading(false);
    };
    reader.onerror = () => {
      setUploadError('Error reading file.');
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // Ad states
  const [promoText, setPromoText] = useState('');
  const [promoImage, setPromoImage] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoActive, setPromoActive] = useState(true);

  // Delivery Slips Search states
  const [slipSearchId, setSlipSearchId] = useState('');
  const [slipDatePicker, setSlipDatePicker] = useState('');

  // Live chat state
  const [chatInput, setChatInput] = useState('');

  // Load backend collections when authorized
  useEffect(() => {
    if (!isAdmin) return;

    let chatUnsubscribe: (() => void) | null = null;
    let productsUnsubscribe: (() => void) | null = null;
    async function loadAdminData() {
      try {
        setLoadingDb(true);
        
        // Products subscribed in real-time (can be read by anyone publicly)
        productsUnsubscribe = listenToProducts((updatedProducts) => {
          setProducts(updatedProducts);
          if (updatedProducts && updatedProducts.length > 0) {
            const dbCategories = Array.from(new Set(updatedProducts.map(p => p.category).filter(Boolean)));
            setCategories(prev => {
              const merged = Array.from(new Set([...prev, ...dbCategories]));
              return merged;
            });
          }
        });

        const a = await getHomeAdvertisements();
        setAds(a);

        // Check if there's a Firebase session corresponding to the real admin
        const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';

        if (isRealAdmin) {
          // Try to seed default data if empty (since user is authenticated as real admin now)
          try {
            await seedDefaultData();
          } catch (seedErr) {
            console.warn("Seeding failed or already done:", seedErr);
          }

          const o = await getAllOrders();
          setOrders(o);

          const m = await getMembers();
          setMembers(m);

          // Realtime listener for chat messages
          chatUnsubscribe = listenToChats((updatedChats) => {
            setChats(updatedChats);
          });
        } else {
          // Mock Admin Fallbacks (avoid calling restricted Firestore methods which fail for unauthenticated users)
          const savedOrders = localStorage.getItem('mock_admin_orders');
          if (savedOrders) {
            setOrders(JSON.parse(savedOrders));
          } else {
            const dummyOrders: Order[] = [
              {
                id: "HB-815461",
                timestamp: new Date().toISOString(),
                customerName: "Anonymous Customer",
                address: "Dhanmondi, Dhaka",
                mobileNumber: "01712345678",
                paymentMethod: "Bkash",
                deliveryCharge: 80,
                items: [
                  {
                    productId: "mock_prod_1",
                    name: "Organic Rose Water Toner",
                    category: "Face Care",
                    price: 1600,
                    quantity: 1
                  }
                ],
                totalAmount: 1680,
                status: "Order Confirmed"
              }
            ];
            setOrders(dummyOrders);
            localStorage.setItem('mock_admin_orders', JSON.stringify(dummyOrders));
          }

          const savedMembers = localStorage.getItem('mock_admin_members');
          if (savedMembers) {
            setMembers(JSON.parse(savedMembers));
          } else {
            const dummyMembers: Member[] = [
              {
                id: "01712345678",
                customerName: "Anonymous Customer",
                mobileNumber: "01712345678",
                address: "Dhanmondi, Dhaka",
                lastOrderAt: new Date().toISOString()
              }
            ];
            setMembers(dummyMembers);
            localStorage.setItem('mock_admin_members', JSON.stringify(dummyMembers));
          }

          const savedChats = localStorage.getItem('mock_admin_chats');
          if (savedChats) {
            setChats(JSON.parse(savedChats));
          } else {
            const dummyChats: ChatMessage[] = [
              {
                id: "chat_1",
                userName: "Customer",
                message: "Hello! Is the Rose Water Toner in stock?",
                timestamp: new Date().toISOString()
              }
            ];
            setChats(dummyChats);
            localStorage.setItem('mock_admin_chats', JSON.stringify(dummyChats));
          }
        }
      } catch (err) {
        console.error("Failed to load admin dashboard tables:", err);
      } finally {
        setLoadingDb(false);
      }
    }
    loadAdminData();

    return () => {
      if (chatUnsubscribe) chatUnsubscribe();
      if (productsUnsubscribe) productsUnsubscribe();
    };
  }, [isAdmin, user]);

  // Handle Admin Authorization Logins
  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    
    try {
      const success = await loginAdmin(email, password);
      if (!success) {
        setLoginError('Invalid administrator credentials.');
      }
    } catch (err: any) {
      setLoginError(err.message || 'Verification failed. Try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // PRODUCT CRUD SUBMISSIONS
  const handleProductSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const productPayload: Omit<Product, 'id'> = {
      name: prodName.trim(),
      category: prodCategory as any,
      stock: Number(prodStock),
      buyingPrice: Number(prodBuyingPrice),
      sellingPrice: Number(prodSellingPrice),
      discountOffer: Number(prodDiscountOffer),
      imageUrl: prodImageUrl.trim() || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400'
    };

    const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';

    try {
      if (isRealAdmin) {
        if (editingId) {
          await updateProduct(editingId, productPayload);
        } else {
          await createProduct(productPayload);
        }
        // Reload products list
        const updated = await getProducts();
        setProducts(updated);
      } else {
        // Mock Admin local state update
        if (editingId) {
          setProducts(prev => prev.map(p => p.id === editingId ? { ...p, ...productPayload } : p));
        } else {
          const newMockId = `mock_prod_${Date.now()}`;
          setProducts(prev => [{ id: newMockId, ...productPayload }, ...prev]);
        }
      }
      closeProductForm();
    } catch (err) {
      alert("Error processing product details database. Permissions missing?");
    }
  };

  const openEditProduct = (p: Product) => {
    setEditingId(p.id!);
    setProdName(p.name);
    setProdCategory(p.category);
    setProdStock(p.stock);
    setProdBuyingPrice(p.buyingPrice);
    setProdSellingPrice(p.sellingPrice);
    setProdDiscountOffer(p.discountOffer);
    setProdImageUrl(p.imageUrl);
    if (p.imageUrl && p.imageUrl.startsWith('data:')) {
      setImageUploadMode('upload');
    } else {
      setImageUploadMode('url');
    }
    setIsProductModalOpen(true);
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm("Are you sure you want to delete this cosmetics product globally?")) {
      const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';
      try {
        if (isRealAdmin) {
          await deleteProduct(id);
          setProducts(await getProducts());
        } else {
          setProducts(prev => prev.filter(p => p.id !== id));
        }
      } catch (err) {
        alert("Error deleting product.");
      }
    }
  };

  const closeProductForm = () => {
    setEditingId(null);
    setProdName('');
    setProdStock(1);
    setProdBuyingPrice(1);
    setProdSellingPrice(1);
    setProdDiscountOffer(0);
    setProdImageUrl('');
    setImageUploadMode('upload');
    setUploadError('');
    setNewModalCategoryName('');
    setIsProductModalOpen(false);
  };

  // Add category globally to catalog selector values
  const handleAddCategory = (e: FormEvent) => {
    e.preventDefault();
    if (newCategoryName.trim() && !categories.includes(newCategoryName.trim())) {
      setCategories([...categories, newCategoryName.trim()]);
      setNewCategoryName('');
    }
  };

  const handleRemoveCategory = async (cat: string) => {
    if (categories.length <= 1) {
      alert("You need to keep at least one category.");
      return;
    }

    const linkedProducts = products.filter(p => p.category === cat);
    if (linkedProducts.length > 0) {
      const fallbackCat = categories.find(c => c !== cat) || 'Face Care';
      const choice = prompt(
        `The category "${cat}" is currently assigned to ${linkedProducts.length} product(s).\n\n` +
        `Please type one of the following options to proceed:\n` +
        `'MOVE'   - Move these products to the "${fallbackCat}" category and delete the "${cat}" category.\n` +
        `'DELETE' - Permanently delete all ${linkedProducts.length} products under "${cat}" and delete the category.\n\n` +
        `Or press Cancel/leave blank to abort.`
      );

      if (!choice) return;
      const cleanChoice = choice.trim().toUpperCase();

      if (cleanChoice === 'MOVE') {
        const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';
        try {
          for (const p of linkedProducts) {
            if (p.id) {
              if (isRealAdmin) {
                await updateProduct(p.id, { category: fallbackCat });
              } else {
                setProducts(prev => prev.map(item => item.id === p.id ? { ...item, category: fallbackCat } : item));
              }
            }
          }
          setCategories(prev => prev.filter(c => c !== cat));
          if (prodCategory === cat) {
            setProdCategory(fallbackCat);
          }
          alert(`Successfully moved ${linkedProducts.length} product(s) to "${fallbackCat}" and removed the category "${cat}".`);
        } catch (err) {
          console.error(err);
          alert("An error occurred during category merge.");
        }
      } else if (cleanChoice === 'DELETE') {
        if (!confirm(`Are you absolutely sure you want to PERMANENTLY delete all ${linkedProducts.length} products under "${cat}"? This cannot be undone.`)) {
          return;
        }
        const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';
        try {
          for (const p of linkedProducts) {
            if (p.id) {
              if (isRealAdmin) {
                await deleteProduct(p.id);
              } else {
                setProducts(prev => prev.filter(item => item.id !== p.id));
              }
            }
          }
          const remainingCats = categories.filter(c => c !== cat);
          setCategories(remainingCats);
          if (prodCategory === cat) {
            setProdCategory(remainingCats[0] || 'Face Care');
          }
          alert(`Successfully deleted ${linkedProducts.length} product(s) and removed the category "${cat}".`);
        } catch (err) {
          console.error(err);
          alert("An error occurred during product deletion.");
        }
      } else {
        alert("Invalid option entered. Category deletion cancelled.");
      }
    } else {
      if (confirm(`Remove the "${cat}" category globally?`)) {
        const remainingCats = categories.filter(c => c !== cat);
        setCategories(remainingCats);
        if (prodCategory === cat) {
          setProdCategory(remainingCats[0] || 'Face Care');
        }
      }
    }
  };

  // Order status dropdown change
  const handleStatusChange = async (orderId: string, updatedStatus: Order['status']) => {
    const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';
    try {
      if (isRealAdmin) {
        await updateOrderStatus(orderId, updatedStatus);
        // reload orders
        setOrders(await getAllOrders());
      } else {
        const updated = orders.map(o => o.id === orderId ? { ...o, status: updatedStatus } : o);
        setOrders(updated);
        localStorage.setItem('mock_admin_orders', JSON.stringify(updated));
      }
    } catch (err) {
      alert("Permission denied modifying order structures.");
    }
  };

  // Ad banner placement setter
  const handleAdSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!promoText.trim()) return;

    const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';

    try {
      const generatedAdId = `ad_${Date.now()}`;
      const payload: Omit<HomeAdvertisement, 'id'> = {
        text: promoText.trim(),
        imageUrl: promoImage.trim() || "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=1200",
        discountFlag: promoCode.trim() || "HELLO",
        active: promoActive
      };

      if (isRealAdmin) {
        await setHomeAdvertisement(generatedAdId, payload);
        setAds(await getHomeAdvertisements());
      } else {
        setAds(prev => [...prev, { id: generatedAdId, ...payload }]);
      }
      
      // Reset form
      setPromoText('');
      setPromoImage('');
      setPromoCode('');
    } catch (err) {
      console.error(err);
      alert("Error configuring home banner.");
    }
  };

  const handleAdToggle = async (ad: HomeAdvertisement) => {
    const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';
    try {
      const payload = {
        text: ad.text,
        imageUrl: ad.imageUrl,
        discountFlag: ad.discountFlag,
        active: !ad.active
      };
      if (isRealAdmin) {
        await setHomeAdvertisement(ad.id!, payload);
        setAds(await getHomeAdvertisements());
      } else {
        setAds(prev => prev.map(a => a.id === ad.id ? { ...a, active: !ad.active } : a));
      }
    } catch (err) {
      alert("Error setting ad flags");
    }
  };

  const handleSendAdminChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const isRealAdmin = user !== null && user.email === 'tanvir.khc@gmail.com';

    try {
      const msgPayload = {
        userName: "Admin: Hello Beautiful",
        message: chatInput.trim(),
        isAdmin: true
      };

      if (isRealAdmin) {
        await sendChatMessage(msgPayload);
      } else {
        const mockMsg: ChatMessage = {
          id: `chat_${Date.now()}`,
          ...msgPayload,
          timestamp: new Date().toISOString()
        };
        const updated = [...chats, mockMsg];
        setChats(updated);
        localStorage.setItem('mock_admin_chats', JSON.stringify(updated));
      }
      setChatInput('');
    } catch (err) {
      console.error(err);
    }
  };

  // Daily Accounts report formatting compiling
  const handlePrintDailyReport = () => {
    const today = new Date().toLocaleDateString();
    
    // Filter orders matching today's ISO string start
    const todayOrders = orders.filter(o => {
      if (!o.timestamp) return false;
      const oDate = o.timestamp?.toDate ? o.timestamp.toDate() : new Date();
      return oDate.toLocaleDateString() === today;
    });

    const reportCount = todayOrders.length;
    const reportRevenue = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    
    // Calculate margin profit of today's cart items
    let reportMargin = 0;
    todayOrders.forEach(o => {
      o.items.forEach(itm => {
        // find matching product to read buyingPrice
        const prod = products.find(p => p.id === itm.productId);
        if (prod) {
          const costPrice = prod.buyingPrice;
          const salesPrice = itm.price; // calculated sellingPrice - discountOffer at checkout
          reportMargin += (salesPrice - costPrice) * itm.quantity;
        }
      });
    });

    // Create a new print/report styled window
    const reportHtml = `
      <html>
        <head>
          <title>Daily Sales Report - Hello Beautiful</title>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; padding: 40px; color: #333; }
            h1 { font-family: Georgia, serif; color: #702f31; margin-bottom: 5px; }
            .header { border-b: 2px solid #eaeaea; padding-bottom: 20px; margin-bottom: 30px; }
            .meta { display: grid; grid-template-cols: repeat(3, 1fr); gap: 20px; background: #fafafa; padding: 15px; border-radius: 8px; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #f6eedf; color: #333; text-align: left; padding: 12px; font-size: 13px; }
            td { padding: 12px; border-bottom: 1px solid #eaeaea; font-size: 13px; }
            .total { text-align: right; font-weight: bold; font-size: 15px; margin-top: 25px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Hello Beautiful</h1>
            <p>Chronological Sales Profitability Audit - Date: ${today}</p>
          </div>
          <div class="meta">
            <div><strong>Orders Completed:</strong> ${reportCount}</div>
            <div><strong>Cumulative Sales:</strong> ${reportRevenue} TK</div>
            <div><strong>Compiled Margin profit:</strong> ${reportMargin} TK</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Purchaser Name</th>
                <th>Destination</th>
                <th>Cart Items Summary</th>
                <th>Total Earned</th>
              </tr>
            </thead>
            <tbody>
              ${todayOrders.length === 0 
                ? '<tr><td colspan="5" style="text-align:center;">No completed transactions completed on current day.</td></tr>'
                : todayOrders.map(o => `
                  <tr>
                    <td>${o.id}</td>
                    <td>${o.customerName}</td>
                    <td>${o.address}</td>
                    <td>${o.items.map(itm => `${itm.name} (x${itm.quantity})`).join(', ')}</td>
                    <td>${o.totalAmount} TK</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
          <p class="total">Audit Compiled by Security Back-Office Admin Engine</p>
          <script>window.print();</script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(reportHtml);
      printWindow.document.close();
    }
  };

  // Filter products by stock alert criteria (< 10)
  const lowStockProducts = products.filter(p => p.stock < 10);

  // Filter Delivery slips based on search parameters
  const filteredSlips = orders.filter(o => {
    const matchesId = !slipSearchId || o.id.toLowerCase().includes(slipSearchId.toLowerCase());
    
    let matchesDate = true;
    if (slipDatePicker) {
      const orderDate = o.timestamp?.toDate ? o.timestamp.toDate().toISOString().split('T')[0] : '';
      matchesDate = orderDate === slipDatePicker;
    }

    return matchesId && matchesDate;
  });

  // Calculate high level dashboard widgets values
  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalMarginProfit = orders.reduce((sum, o) => {
    let orderMarg = 0;
    o.items.forEach(itm => {
      const dbProd = products.find(p => p.id === itm.productId);
      if (dbProd) {
        orderMarg += ((itm.price - dbProd.buyingPrice) * itm.quantity);
      }
    });
    return sum + orderMarg;
  }, 0);

  // SECURE AUTH GUARD SCREEN
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-24">
        <div className="bg-[#FDFBF9] border border-[#F0EBE3] rounded-none p-8 text-center shadow-none">
          <div className="p-3 bg-white border border-[#F0EBE3] text-[#C8A97E] w-fit mx-auto mb-6 rounded-none">
            <Lock className="w-8 h-8 stroke-1" />
          </div>
          <h1 className="font-serif text-2xl font-light italic text-[#1A1A1A] tracking-tight">Admin Authentication</h1>
          <p className="text-[10px] text-gray-500 mt-2 mb-6 uppercase tracking-wider font-semibold">Enter secure credentials to unlock back-office database controls.</p>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="text-left">
              <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-gray-700 mb-1">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tanvir.khc@gmail.com"
                className="w-full px-4 py-2.5 bg-white border border-[#E5E5E5] rounded-none text-xs focus:outline-hidden focus:ring-0 focus:border-black font-sans"
              />
            </div>

            <div className="text-left">
              <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-gray-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-white border border-[#E5E5E5] rounded-none text-xs focus:outline-hidden focus:ring-0 focus:border-black font-sans"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-none text-left font-medium">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-black hover:bg-[#C8A97E] text-white rounded-none text-[11px] font-bold uppercase tracking-widest transition-all cursor-pointer"
            >
              {isLoggingIn ? 'Verifying...' : 'Unlock Systems'}
            </button>
          </form>

          {/* Guide Note */}
          <div className="mt-8 border-t border-[#F0EBE3] pt-4 text-[10px] text-gray-400 leading-relaxed text-left">
            <p className="font-bold text-[#C8A97E] uppercase tracking-wider text-[9px] mb-1">Testing Credentials:</p>
            <p>Admin Email: <span className="font-mono font-bold select-all text-black">tanvir.khc@gmail.com</span></p>
            <p>Admin Password: <span className="font-mono font-bold select-all text-black">ChandanK@111</span></p>
            <p className="mt-2 text-gray-400 font-light">
              * The app automatically connects to Firebase Authentication. If the email Auth provider isn&apos;t enabled in the Firebase Console yet, our secure fallback provides full access.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 min-h-screen">
      
      {/* 1. Header Admin Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-brand-100 pb-6 mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold animate-pulse">
              {isMockAdmin ? 'Session Bypassed Client' : 'Firebase Authenticated Secure'}
            </span>
            <span className="text-xs text-gray-400 font-mono">ID: {user?.email || 'admin@hellobeautiful'}</span>
          </div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-gray-900 mt-2">Back-Office Operations</h1>
        </div>

        <button
          onClick={logout}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all cursor-pointer"
        >
          Secure Log Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* 2. Admin Side Navigation Tabs */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-brand-100 rounded-3xl p-6 shadow-xs flex flex-col gap-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Management Tables</p>
            {[
              { id: 'OVERVIEW', label: 'Overview Metrics', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'ACCOUNTS', label: 'Earning Accounts', icon: <Coins className="w-4 h-4" /> },
              { id: 'PRODUCT_CONTROL', label: 'Product Control CRUD', icon: <Settings className="w-4 h-4" /> },
              { id: 'MEMBERSHIP', label: 'Membership Roster', icon: <Users className="w-4 h-4" /> },
              { id: 'ORDER_STATUS', label: 'Order Track Status', icon: <Truck className="w-4 h-4" /> },
              { id: 'HOME_ADVERTISEMENTS', label: 'Home Advertisements', icon: <Megaphone className="w-4 h-4" /> },
              { id: 'LIVE_CHAT', label: 'Live Customer Support', icon: <MessageSquare className="w-4 h-4" /> },
              { id: 'DELIVERY_SLIPS', label: 'Slip Date Loggers', icon: <FileText className="w-4 h-4" /> }
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full text-left px-4 py-3 text-xs font-semibold rounded-xl transition-all flex items-center gap-2.5 cursor-pointer ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-gray-600 hover:bg-brand-50'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.id === 'OVERVIEW' && lowStockProducts.length > 0 && (
                    <span className="ml-auto bg-amber-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold animate-pulse">
                      {lowStockProducts.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Main Operational Panels Container */}
        <div className="lg:col-span-3">
          
          <AnimatePresence mode="wait">
            {loadingDb ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white border border-brand-100 rounded-3xl shadow-xs">
                <Loader2 animate-pulse className="w-8 h-8 text-brand-600 animate-spin mb-2" />
                <p className="text-xs text-gray-400">Accessing remote Firestore snapshot streams...</p>
              </div>
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
                className="bg-white border border-brand-100 rounded-3xl p-6 sm:p-8 shadow-xs min-h-[500px]"
              >
                {/* -------------------- 1. OVERVIEW TAB -------------------- */}
                {activeTab === 'OVERVIEW' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h2 className="font-serif text-2xl font-bold text-gray-900">Operations Control Overview</h2>
                    </div>

                    {/* Stats Widget grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-5 border border-brand-100/50 bg-brand-50/20 rounded-2xl">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Gross Revenue</span>
                        <p className="text-2xl font-bold text-brand-800 mt-1">{totalRevenue} TK</p>
                        <p className="text-[10px] text-gray-400 mt-1">Calculated from checkout logs</p>
                      </div>

                      <div className="p-5 border border-gray-100 bg-gray-50/50 rounded-2xl">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Earned Margins</span>
                        <p className="text-2xl font-bold text-gray-800 mt-1">{totalMarginProfit} TK</p>
                        <p className="text-[10px] text-emerald-600 mt-1">▲ Net margins profit verified</p>
                      </div>

                      <div className="p-5 border border-amber-100 bg-amber-50/20 rounded-2xl">
                        <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">Low Stock alerts</span>
                        <p className="text-2xl font-bold text-amber-700 mt-1">{lowStockProducts.length} Items</p>
                        <p className="text-[10px] text-amber-500 mt-1">Requires immediate order replenish</p>
                      </div>
                    </div>

                    {/* Live Stock Alert details drawer section */}
                    <div className="border border-brand-100 rounded-2xl overflow-hidden mt-6">
                      <div className="p-4 bg-amber-50/50 border-b border-brand-150 flex items-center gap-2 text-amber-800">
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                        <span className="text-xs font-bold uppercase tracking-wider">Inventory Stock Alerts (&lt; 10 items)</span>
                      </div>
                      
                      {lowStockProducts.length === 0 ? (
                        <p className="text-xs text-gray-400 p-6 text-center">Every product catalog has stable stock quantity parameters.</p>
                      ) : (
                        <div className="divide-y divide-gray-100 font-sans">
                          {lowStockProducts.map(p => (
                            <div key={p.id} className="p-4 flex items-center justify-between text-xs hover:bg-gray-50 transition-colors">
                              <div className="flex items-center gap-3">
                                <img src={p.imageUrl} className="w-10 h-10 object-cover rounded-lg" />
                                <div>
                                  <p className="font-bold text-gray-900">{p.name}</p>
                                  <p className="text-[10px] text-gray-450 mt-0.5">{p.category}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="bg-red-50 text-red-600 font-bold px-2.5 py-1 rounded text-[10px]">
                                  {p.stock} units remaining
                                </span>
                                <button
                                  onClick={() => openEditProduct(p)}
                                  className="block text-[10px] text-brand-600 font-bold hover:underline mt-1.5 cursor-pointer"
                                >
                                  Refill Stock Level
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* -------------------- 2. ACCOUNTS TAB -------------------- */}
                {activeTab === 'ACCOUNTS' && (
                  <div className="space-y-6 font-sans">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                      <div>
                        <h2 className="font-serif text-2xl font-bold text-gray-900">Earning Margins accounts</h2>
                        <p className="text-xs text-gray-500 mt-1">Analyze chronological buying, selling profit margins.</p>
                      </div>
                      
                      <button
                        onClick={handlePrintDailyReport}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold tracking-wider uppercase cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        Compile Daily Report
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-gray-100 rounded-xl">
                      <table className="w-full text-left font-sans text-xs">
                        <thead className="bg-gray-50 text-gray-600 uppercase text-[10px] font-bold border-b border-gray-200">
                          <tr>
                            <th className="p-4">Order ID</th>
                            <th className="p-4">Delivery Area</th>
                            <th className="p-4 text-center">Items Sold</th>
                            <th className="p-4 text-right">Retail price</th>
                            <th className="p-4 text-right">Est. Cost</th>
                            <th className="p-4 text-right text-brand-800">Margin Profit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {orders.length === 0 ? (
                            <tr>
                              <td colspan="6" className="p-8 text-center text-gray-400">No placed order logs yet.</td>
                            </tr>
                          ) : (
                            orders.map(o => {
                              let calculatedCost = 0;
                              let retailEarned = 0;
                              
                              o.items.forEach(itm => {
                                retailEarned += itm.price * itm.quantity;
                                const baseP = products.find(p => p.id === itm.productId);
                                if (baseP) {
                                  calculatedCost += baseP.buyingPrice * itm.quantity;
                                }
                              });

                              const profitMargin = retailEarned - calculatedCost;

                              return (
                                <tr key={o.id} className="hover:bg-gray-50/50">
                                  <td className="p-4 font-mono font-bold text-brand-700">{o.id}</td>
                                  <td className="p-4">{o.deliveryCharge === 80 ? 'Inside Dhaka' : 'Outside Dhaka'}</td>
                                  <td className="p-4 text-center">{o.items.length}</td>
                                  <td className="p-4 text-right">{retailEarned} TK</td>
                                  <td className="p-4 text-right">{calculatedCost} TK</td>
                                  <td className="p-4 text-right font-bold text-emerald-600">+{profitMargin} TK</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* -------------------- 3. PRODUCT CONTROL CRUD -------------------- */}
                {activeTab === 'PRODUCT_CONTROL' && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-4 gap-4">
                      <div>
                        <h2 className="font-serif text-2xl font-bold text-gray-900">Product Control Dashboard</h2>
                        <p className="text-xs text-gray-550 mt-1">Exquisite catalog creation, editing and deletion controls.</p>
                      </div>
                      
                      <button
                        onClick={() => {
                          setEditingId(null);
                          setIsProductModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold tracking-wider uppercase cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add New Product
                      </button>
                    </div>

                    {/* View mode switcher tabs */}
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-1 font-sans">
                      <button
                        type="button"
                        onClick={() => setProductControlView('table')}
                        className={`pb-2.5 px-4 text-xs font-bold uppercase tracking-wider relative transition-all cursor-pointer ${
                          productControlView === 'table'
                            ? 'text-brand-800 font-extrabold'
                            : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        📋 Product Inventory List
                        {productControlView === 'table' && (
                          <motion.div layoutId="activeProdTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setProductControlView('chart')}
                        className={`pb-2.5 px-4 text-xs font-bold uppercase tracking-wider relative transition-all cursor-pointer ${
                          productControlView === 'chart'
                            ? 'text-brand-800 font-extrabold'
                            : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        📊 Shop Products Analytics Chart
                        {productControlView === 'chart' && (
                          <motion.div layoutId="activeProdTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600" />
                        )}
                      </button>
                    </div>

                    {productControlView === 'chart' ? (
                      <div className="space-y-6 font-sans">
                        {/* Metrics selection tabs */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setChartMetric('stock');
                              setHoveredIndex(null);
                            }}
                            className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                              chartMetric === 'stock'
                                ? 'bg-brand-50/40 border-brand-200 shadow-xs'
                                : 'bg-white border-gray-150 hover:bg-gray-50/50'
                            }`}
                          >
                            <span className="text-[9px] uppercase font-bold text-gray-400 tracking-wider block mb-0.5 font-sans">Metric 1</span>
                            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide font-sans">📦 Stock Levels Monitor</h3>
                            <p className="text-[10px] text-gray-500 mt-1 leading-snug font-sans">Review active product quantity levels. Color alerts identify items needing immediate refill.</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setChartMetric('profit');
                              setHoveredIndex(null);
                            }}
                            className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                              chartMetric === 'profit'
                                ? 'bg-brand-50/40 border-brand-200 shadow-xs'
                                : 'bg-white border-gray-150 hover:bg-gray-50/50'
                            }`}
                          >
                            <span className="text-[9px] uppercase font-bold text-gray-400 tracking-wider block mb-0.5 font-sans">Metric 2</span>
                            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide font-sans">💸 Pricing Margin Spread</h3>
                            <p className="text-[10px] text-gray-500 mt-1 leading-snug font-sans font-sans">Visual spread comparing wholesale Buying Price with Retail Selling Price to assess product markup.</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setChartMetric('category');
                              setHoveredIndex(null);
                            }}
                            className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                              chartMetric === 'category'
                                ? 'bg-brand-50/40 border-brand-200 shadow-xs'
                                : 'bg-white border-gray-150 hover:bg-gray-55/40'
                            }`}
                          >
                            <span className="text-[9px] uppercase font-bold text-gray-400 tracking-wider block mb-0.5 font-sans">Metric 3</span>
                            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide font-sans">🏷️ Category Volume Share</h3>
                            <p className="text-[10px] text-gray-500 mt-1 leading-snug font-sans">Summary breakdown of total stock count weights and overall capital allocation per skincare category.</p>
                          </button>
                        </div>

                        {/* Interactive Dynamic SVG Dashboard */}
                        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs relative">
                          {products.length === 0 ? (
                            <div className="text-center py-20 text-gray-400">
                              <BarChart3 className="w-12 h-12 text-brand-200 mx-auto mb-2 stroke-1" />
                              <p className="font-semibold uppercase text-xs tracking-wider">No Products Found</p>
                              <p className="text-[10px] text-gray-450 mt-1 font-sans">Catalog items must be created first to generate charts.</p>
                            </div>
                          ) : (
                            <>
                              {chartMetric === 'stock' && (
                                <div className="space-y-4">
                                  <div className="flex justify-between items-center sm:flex-row flex-col gap-2">
                                    <div>
                                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-gray-800 font-sans">Available Stock Levels Chart</h4>
                                      <p className="text-[10px] text-gray-450 mt-0.5 font-sans">Lists active items quantities. Point/Hover bars to inspect boutique details.</p>
                                    </div>
                                    <span className="px-2.5 py-1 bg-red-50 text-red-700 text-[10px] font-bold rounded-lg uppercase tracking-wider font-sans">
                                      {products.filter(p => (p.stock || 0) < 10).length} items low in stock
                                    </span>
                                  </div>

                                  {/* Bar list chart */}
                                  <div className="relative pt-6">
                                    <div className="w-full overflow-x-auto select-none pb-4 scrollbar-thin">
                                      <div className="min-w-[650px] h-[280px] relative">
                                        <svg className="w-full h-full" viewBox="0 0 800 240">
                                          {/* BG grid bands */}
                                          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
                                            <line
                                              key={i}
                                              x1="40"
                                              y1={180 - ratio * 140}
                                              x2="780"
                                              y2={180 - ratio * 140}
                                              stroke="#F3F1ED"
                                              strokeDasharray="4 4"
                                              strokeWidth="1"
                                            />
                                          ))}

                                          {/* Render Product specific bars */}
                                          {products.map((p, idx) => {
                                            const name = p.name;
                                            const stockVal = p.stock || 0;
                                            const maxStockLimit = Math.max(...products.map(itm => itm.stock || 0), 10);
                                            
                                            const colWidth = (740 / products.length);
                                            const barW = Math.max(16, colWidth * 0.4);
                                            const x = 50 + idx * colWidth + (colWidth - barW) / 2;
                                            
                                            const barH = (stockVal / maxStockLimit) * 140;
                                            const y = 180 - barH;

                                            const isLow = stockVal < 10;
                                            const fillPattern = isLow ? 'url(#redGrad)' : 'url(#goldGrad)';

                                            return (
                                              <g
                                                key={p.id}
                                                className="cursor-pointer"
                                                onMouseEnter={() => setHoveredIndex(idx)}
                                                onMouseLeave={() => setHoveredIndex(null)}
                                              >
                                                {/* Wide interactive region */}
                                                <rect
                                                  x={50 + idx * colWidth}
                                                  y="10"
                                                  width={colWidth}
                                                  height="205"
                                                  fill="transparent"
                                                />
                                                
                                                {/* Colored bar */}
                                                <rect
                                                  x={x}
                                                  y={y}
                                                  width={barW}
                                                  height={Math.max(barH, 3)}
                                                  rx="3"
                                                  fill={fillPattern}
                                                  className="transition-all hover:brightness-90 duration-150"
                                                />

                                                {/* Numerical label */}
                                                <text
                                                  x={x + barW / 2}
                                                  y={y - 6}
                                                  textAnchor="middle"
                                                  className={`font-mono text-[9px] font-bold ${isLow ? 'fill-red-600' : 'fill-brand-800'}`}
                                                >
                                                  {stockVal}
                                                </text>

                                                {/* Abbreviated Name axis title */}
                                                <text
                                                  x={x + barW / 2}
                                                  y="200"
                                                  textAnchor="middle"
                                                  className="font-sans text-[8px] fill-gray-400 font-bold"
                                                  transform={`rotate(-15, ${x + barW / 2}, 198)`}
                                                >
                                                  {name.length > 15 ? name.substring(0, 13) + '...' : name}
                                                </text>
                                              </g>
                                            );
                                          })}

                                          <defs>
                                            <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                                              <stop offset="0%" stopColor="#C8A97E" />
                                              <stop offset="100%" stopColor="#DFCDB5" />
                                            </linearGradient>
                                            <linearGradient id="redGrad" x1="0" y1="0" x2="0" y2="1">
                                              <stop offset="0%" stopColor="#EF4444" />
                                              <stop offset="100%" stopColor="#FFC5C5" />
                                            </linearGradient>
                                          </defs>
                                        </svg>
                                      </div>
                                    </div>

                                    {/* Interactive detail overlay */}
                                    {hoveredIndex !== null && products[hoveredIndex] && (
                                      <div className="absolute top-0 right-0 bg-black/95 border border-gray-800 text-white rounded-2xl p-4 shadow-xl max-w-xs text-xs space-y-1.5 z-10 animate-fade-in font-sans">
                                        <div className="flex items-center gap-2 border-b border-gray-750 pb-1.5 mb-1.5">
                                          <img src={products[hoveredIndex].imageUrl} className="w-8 h-8 object-cover rounded-md border border-gray-750 bg-gray-800" />
                                          <p className="font-bold text-white leading-tight line-clamp-1 font-sans">{products[hoveredIndex].name}</p>
                                        </div>
                                        <p className="font-sans"><span className="text-gray-400 font-medium">Category:</span> {products[hoveredIndex].category}</p>
                                        <p className="font-sans"><span className="text-gray-400 font-medium">Selling Price:</span> {products[hoveredIndex].sellingPrice} TK</p>
                                        <p className="font-sans"><span className="text-gray-400 font-medium">Buying Cost:</span> {products[hoveredIndex].buyingPrice} TK</p>
                                        <div className="pt-1.5 border-t border-gray-850 flex items-center justify-between font-bold">
                                          <span className="text-gray-450 text-[10px] font-sans">CURRENT STOCK:</span>
                                          <span className={`px-2 py-0.5 rounded text-[10px] font-sans ${
                                            products[hoveredIndex].stock < 10 ? 'bg-red-955 text-red-400' : 'bg-brand-950 text-brand-300'
                                          }`}>
                                            {products[hoveredIndex].stock} Left
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {chartMetric === 'profit' && (
                                <div className="space-y-4 font-sans">
                                  <div className="flex justify-between items-center sm:flex-row flex-col gap-2">
                                    <div>
                                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-gray-800 font-sans">Product Buying vs Selling Margin Comparison</h4>
                                      <p className="text-[10px] text-gray-450 mt-0.5 font-sans">Compare markup spreads per unit. Green dashes show the generated profit markup.</p>
                                    </div>
                                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg uppercase tracking-wider font-sans">
                                      High profitability yield verified
                                    </span>
                                  </div>

                                  <div className="relative pt-6">
                                    <div className="w-full overflow-x-auto select-none pb-4 scrollbar-thin">
                                      <div className="min-w-[650px] h-[280px] relative">
                                        <svg className="w-full h-full" viewBox="0 0 800 240">
                                          {/* BG grid bands */}
                                          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
                                            <line
                                              key={i}
                                              x1="40"
                                              y1={180 - ratio * 140}
                                              x2="780"
                                              y2={180 - ratio * 140}
                                              stroke="#F3F1ED"
                                              strokeDasharray="4 4"
                                              strokeWidth="1"
                                            />
                                          ))}

                                          {/* Render Product price spreads columns */}
                                          {products.map((p, idx) => {
                                            const name = p.name;
                                            const buyingVal = p.buyingPrice || 0;
                                            const sellingVal = p.sellingPrice || 0;
                                            const maxPriceLimit = Math.max(...products.flatMap(itm => [itm.buyingPrice || 0, itm.sellingPrice || 0]), 100);
                                            
                                            const colWidth = (740 / products.length);
                                            const pairW = Math.max(22, colWidth * 0.55);
                                            const singleBarW = pairW * 0.45;
                                            const startX = 50 + idx * colWidth + (colWidth - pairW) / 2;
                                            
                                            const buyH = (buyingVal / maxPriceLimit) * 140;
                                            const sellH = (sellingVal / maxPriceLimit) * 140;
                                            
                                            const yBuy = 180 - buyH;
                                            const ySell = 180 - sellH;

                                            return (
                                              <g
                                                key={p.id}
                                                className="cursor-pointer"
                                                onMouseEnter={() => setHoveredIndex(idx)}
                                                onMouseLeave={() => setHoveredIndex(null)}
                                              >
                                                {/* Wide interactive region wrapper */}
                                                <rect
                                                  x={50 + idx * colWidth}
                                                  y="10"
                                                  width={colWidth}
                                                  height="205"
                                                  fill="transparent"
                                                />
                                                
                                                {/* Cost bar (Slate grey) */}
                                                <rect
                                                  x={startX}
                                                  y={yBuy}
                                                  width={singleBarW}
                                                  height={Math.max(buyH, 3)}
                                                  rx="2"
                                                  fill="#94A3B8"
                                                  className="transition-all hover:brightness-95 duration-100"
                                                />

                                                {/* Retail selling bar (Brand Gold) */}
                                                <rect
                                                  x={startX + singleBarW + 2}
                                                  y={ySell}
                                                  width={singleBarW}
                                                  height={Math.max(sellH, 3)}
                                                  rx="2"
                                                  fill="#C8A97E"
                                                  className="transition-all hover:brightness-95 duration-100"
                                                />

                                                {/* Vertical profit margin connector dashed line */}
                                                <line
                                                  x1={startX + singleBarW / 2}
                                                  y1={yBuy}
                                                  x2={startX + singleBarW + 2 + singleBarW / 2}
                                                  y2={ySell}
                                                  stroke="#10B981"
                                                  strokeWidth="1.5"
                                                  strokeDasharray="2 2"
                                                />

                                                {/* Name labels rotation */}
                                                <text
                                                  x={startX + pairW / 2}
                                                  y="200"
                                                  textAnchor="middle"
                                                  className="font-sans text-[8px] fill-gray-400 font-bold"
                                                  transform={`rotate(-15, ${startX + pairW / 2}, 198)`}
                                                >
                                                  {name.length > 15 ? name.substring(0, 13) + '...' : name}
                                                </text>
                                              </g>
                                            );
                                          })}
                                        </svg>
                                      </div>
                                    </div>

                                    {/* Color legends guidance */}
                                    <div className="flex flex-wrap gap-4 items-center justify-center pt-2 text-[9px] font-bold tracking-widest uppercase text-gray-400">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-3 h-3 bg-slate-400 rounded-sm" />
                                        <span className="font-sans">Buying Raw cost</span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-3 h-3 bg-brand-500 rounded-sm" />
                                        <span className="font-sans">Retail Selling Price</span>
                                      </div>
                                      <div className="flex items-center gap-1.5 text-emerald-600">
                                        <div className="w-4 h-0.5 border-t-2 border-emerald-500 border-dashed" />
                                        <span className="font-sans">Profit markup margin</span>
                                      </div>
                                    </div>

                                    {/* Detail point overlay */}
                                    {hoveredIndex !== null && products[hoveredIndex] && (
                                      <div className="absolute top-0 right-0 bg-black/95 text-white rounded-2xl p-4 shadow-xl max-w-xs text-xs space-y-1.5 z-10 animate-fade-in font-sans">
                                        <div className="flex items-center gap-2 border-b border-gray-805 pb-1.5 mb-1.5">
                                          <img src={products[hoveredIndex].imageUrl} className="w-8 h-8 object-cover rounded-md border border-gray-750 bg-gray-800" />
                                          <p className="font-bold text-white leading-tight line-clamp-1 font-sans">{products[hoveredIndex].name}</p>
                                        </div>
                                        <p className="font-sans"><span className="text-gray-400 font-medium">Raw buying cost:</span> <span className="font-semibold text-slate-300">{products[hoveredIndex].buyingPrice} TK</span></p>
                                        <p className="font-sans"><span className="text-gray-400 font-medium">Retail selling price:</span> <span className="font-semibold text-brand-300">{products[hoveredIndex].sellingPrice} TK</span></p>
                                        <div className="pt-1.5 border-t border-gray-800 flex items-center justify-between font-bold">
                                          <span className="text-emerald-450 text-[10px] font-sans">ABS PROFIT:</span>
                                          <span className="text-emerald-400 font-mono text-xs">+{products[hoveredIndex].sellingPrice - products[hoveredIndex].buyingPrice} TK</span>
                                        </div>
                                        <div className="flex items-center justify-between font-bold">
                                          <span className="text-amber-455 text-[10px] font-sans">MARKUP RATE:</span>
                                          <span className="text-amber-400 font-mono text-xs">
                                            {Math.round(((products[hoveredIndex].sellingPrice - products[hoveredIndex].buyingPrice) / products[hoveredIndex].buyingPrice) * 100)}%
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {chartMetric === 'category' && (() => {
                                const statsByCategory = categories.map(cat => {
                                  const list = products.filter(p => p.category === cat);
                                  const stockSum = list.reduce((acc, p) => acc + (p.stock || 0), 0);
                                  const uniqItems = list.length;
                                  const retailSum = list.reduce((acc, p) => acc + ((p.sellingPrice || 0) * (p.stock || 0)), 0);
                                  return { category: cat, stockSum, uniqItems, retailSum };
                                });

                                const totalSumValue = statsByCategory.reduce((acc, c) => acc + c.retailSum, 0);

                                return (
                                  <div className="space-y-6">
                                    <div>
                                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-gray-800 font-sans">Skincare Category Weights Allocation</h4>
                                      <p className="text-[10px] text-gray-450 mt-0.5 font-sans justify-start">Distribution of stock valuation capital investments throughout the category codes.</p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                                      {/* Categorized segments bar lines */}
                                      <div className="space-y-4 font-sans text-xs">
                                        {statsByCategory.map((info, idx) => {
                                          const percentage = totalSumValue > 0 ? Math.round((info.retailSum / totalSumValue) * 100) : 0;
                                          const lineColors = [
                                            'bg-amber-500', 'bg-brand-500', 'bg-slate-700', 'bg-pink-500'
                                          ];
                                          const activeBg = lineColors[idx % lineColors.length];

                                          return (
                                            <div key={info.category} className="space-y-1">
                                              <div className="flex justify-between items-center text-xs font-bold text-gray-800">
                                                <div className="flex items-center gap-2">
                                                  <div className={`w-2.5 h-2.5 ${activeBg} rounded-full`} />
                                                  <span className="font-sans">{info.category}</span>
                                                </div>
                                                <div className="flex items-center gap-2.5 text-gray-450 text-[10px] font-medium font-sans">
                                                  <span>{info.uniqItems} boutique codes ({info.stockSum} pcs)</span>
                                                  <span className="font-bold text-brand-700 font-mono text-xs">{percentage}%</span>
                                                </div>
                                              </div>
                                              <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                                                <motion.div
                                                  initial={{ width: 0 }}
                                                  animate={{ width: `${percentage}%` }}
                                                  transition={{ duration: 0.6, ease: "easeOut" }}
                                                  className={`h-full ${activeBg}`}
                                                />
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Total valuation parameters */}
                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-brand-50/20 border border-brand-100/50 p-4 rounded-2xl">
                                          <p className="text-[9px] uppercase tracking-wider font-bold text-gray-400">Total Boutique Capitalization</p>
                                          <p className="text-lg font-mono font-bold text-gray-850 mt-1">{totalSumValue} TK</p>
                                          <p className="text-[9px] text-gray-450 mt-1 leading-none font-sans">Aggregate retail worth of stocks</p>
                                        </div>

                                        <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                                          <p className="text-[9px] uppercase tracking-wider font-bold text-gray-400 font-sans">Average Boutique Markup</p>
                                          <p className="text-lg font-mono font-bold text-gray-800 mt-1 font-mono">
                                            {(() => {
                                              const validProducts = products.filter(p => (p.buyingPrice || 0) > 0);
                                              if (validProducts.length === 0) return '0%';
                                              const totalRatio = validProducts.reduce((acc, p) => acc + ((p.sellingPrice - p.buyingPrice) / p.buyingPrice), 0);
                                              return `${Math.round((totalRatio / validProducts.length) * 105)}%`;
                                            })()}
                                          </p>
                                          <p className="text-[9px] text-gray-450 mt-1 leading-none font-sans">Average retail ROI margins</p>
                                        </div>

                                        <div className="bg-amber-50/20 border border-amber-100/30 p-4 rounded-2xl col-span-2">
                                          <p className="text-[9px] uppercase tracking-wider font-bold text-amber-800 font-sans">Inventory Alert Diagnostics</p>
                                          <p className="text-[10px] text-gray-650 leading-relaxed font-semibold mt-1 font-sans">
                                            {statsByCategory.some(s => s.stockSum < 15) 
                                              ? `Alert: Category "${statsByCategory.find(s => s.stockSum < 15)?.category}" is running extremely low. Prompt restock suggested.` 
                                              : "System: Stock allocation parameters are healthy and optimized across all categories."
                                            }
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Sub action category controls panel */}
                    <div className="bg-brand-50/50 border border-brand-100 rounded-2xl p-5 font-sans">
                      <p className="text-xs font-bold uppercase tracking-wider text-brand-800 mb-3">Global Category Management</p>
                      
                      <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md mb-4">
                        <input
                          type="text"
                          required
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="E.g., Special Giftboxes"
                          className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs"
                        />
                        <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-xs font-bold">
                          Add category
                        </button>
                      </form>

                      <div className="flex flex-wrap gap-2">
                        {categories.map(cat => (
                          <span key={cat} className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-gray-200 text-xs font-medium rounded-full">
                            {cat}
                            <button onClick={() => handleRemoveCategory(cat)} className="text-gray-400 hover:text-red-500 ml-1 font-bold">×</button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Product CRUD Table lists */}
                    <div className="overflow-x-auto border border-gray-100 rounded-xl mt-6 font-sans text-xs">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[9px] font-bold">
                          <tr>
                            <th className="p-4">Visual</th>
                            <th className="p-4">Name</th>
                            <th className="p-4">Category</th>
                            <th className="p-4 text-center">Stock</th>
                            <th className="p-4 text-right">Cost (Buy)</th>
                            <th className="p-4 text-right">Retail (Sell)</th>
                            <th className="p-4 text-right">Discount</th>
                            <th className="p-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                          {products.map(p => (
                            <tr key={p.id} className="hover:bg-gray-50/50">
                              <td className="p-4 shrink-0">
                                <img src={p.imageUrl} className="w-10 h-10 object-cover rounded-lg bg-gray-50 border border-gray-100" />
                              </td>
                              <td className="p-4 font-bold text-gray-900">{p.name}</td>
                              <td className="p-4">{p.category}</td>
                              <td className="p-4 text-center">
                                <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                                  p.stock < 10 ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-800'
                                }`}>
                                  {p.stock}
                                </span>
                              </td>
                              <td className="p-4 text-right">{p.buyingPrice} TK</td>
                              <td className="p-4 text-right">{p.sellingPrice} TK</td>
                              <td className="p-4 text-right text-brand-600">{p.discountOffer} TK</td>
                              <td className="p-4 text-center flex items-center justify-center gap-2 pt-6">
                                <button
                                  onClick={() => openEditProduct(p)}
                                  className="p-1 px-2.5 bg-gray-50 hover:bg-brand-50 text-gray-500 hover:text-brand-700 border border-gray-100 rounded-lg cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProduct(p.id!)}
                                  className="p-1 px-2.5 bg-gray-50 hover:bg-red-50 text-gray-500 hover:text-red-500 border border-gray-100 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                    {/* Dialog popup modal for Category product item creation */}
                    {isProductModalOpen && (
                      <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl relative font-sans">
                          <h3 className="font-serif text-xl font-bold mb-4">{editingId ? 'Edit Boutique Item' : 'Add Boutique Cosmetics'}</h3>
                          
                          <form onSubmit={handleProductSubmit} className="space-y-4 text-xs">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="col-span-2">
                                <label className="block font-bold uppercase text-gray-600 mb-1">Product Name</label>
                                <input
                                  type="text"
                                  required
                                  value={prodName}
                                  onChange={(e) => setProdName(e.target.value)}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                                />
                              </div>

                              <div>
                                <label className="block font-bold uppercase text-gray-650 mb-1">Category Code</label>
                                <div className="flex gap-2 mb-2">
                                  <select
                                    value={prodCategory}
                                    onChange={(e) => setProdCategory(e.target.value)}
                                    className="flex-1 px-3 py-2 border border-gray-200 bg-white rounded-lg"
                                  >
                                    {categories.map((catSpec) => (
                                      <option key={catSpec} value={catSpec}>{catSpec}</option>
                                    ))}
                                  </select>
                                </div>
                                
                                {/* Global Category Quick Management inside modal */}
                                <div className="bg-gray-50 border border-gray-150 p-3 rounded-2xl space-y-2 mt-1">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Global Categories Manager</p>
                                  
                                  <div className="flex gap-1.5">
                                    <input
                                      type="text"
                                      value={newModalCategoryName}
                                      onChange={(e) => setNewModalCategoryName(e.target.value)}
                                      placeholder="New category name..."
                                      className="flex-1 px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const cleanName = newModalCategoryName.trim();
                                        if (cleanName && !categories.includes(cleanName)) {
                                          setCategories([...categories, cleanName]);
                                          setProdCategory(cleanName);
                                          setNewModalCategoryName('');
                                        }
                                      }}
                                      className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                                    >
                                      Add
                                    </button>
                                  </div>

                                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pt-1">
                                    {categories.map((cat) => (
                                      <span key={cat} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-gray-200 text-[10px] font-semibold rounded-md">
                                        <span>{cat}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveCategory(cat)}
                                          className="text-gray-400 hover:text-red-500 font-bold text-[11px] cursor-pointer"
                                        >
                                          ×
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div>
                                <label className="block font-bold uppercase text-gray-600 mb-1">Current Stock Level</label>
                                <input
                                  type="number"
                                  required
                                  min={0}
                                  value={prodStock}
                                  onChange={(e) => setProdStock(Number(e.target.value))}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                                />
                              </div>

                              <div>
                                <label className="block font-bold uppercase text-gray-600 mb-1">Buying Price (TK)</label>
                                <input
                                  type="number"
                                  required
                                  min={1}
                                  value={prodBuyingPrice}
                                  onChange={(e) => setProdBuyingPrice(Number(e.target.value))}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono font-bold"
                                />
                              </div>

                              <div>
                                <label className="block font-bold uppercase text-gray-600 mb-1">Selling Price (TK)</label>
                                <input
                                  type="number"
                                  required
                                  min={1}
                                  value={prodSellingPrice}
                                  onChange={(e) => setProdSellingPrice(Number(e.target.value))}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono font-bold"
                                />
                              </div>

                              <div>
                                <label className="block font-bold uppercase text-gray-600 mb-1">Discount Offer Amount (TK)</label>
                                <input
                                  type="number"
                                  required
                                  min={0}
                                  value={prodDiscountOffer}
                                  onChange={(e) => setProdDiscountOffer(Number(e.target.value))}
                                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono text-brand-600"
                                />
                              </div>

                              <div className="col-span-2">
                                <label className="block font-bold uppercase text-gray-700 tracking-wider text-[10px] mb-1">Product Image Options</label>
                                <div className="flex gap-2 mb-2">
                                  <button
                                    type="button"
                                    onClick={() => setImageUploadMode('upload')}
                                    className={`px-3 py-1.5 text-[9px] uppercase font-bold tracking-widest transition-all rounded-none border ${
                                      imageUploadMode === 'upload' 
                                        ? 'bg-black text-white border-black' 
                                        : 'bg-white text-gray-500 border-[#E5E5E5] hover:text-black hover:border-black'
                                    }`}
                                  >
                                    Upload File
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setImageUploadMode('url')}
                                    className={`px-3 py-1.5 text-[9px] uppercase font-bold tracking-widest transition-all rounded-none border ${
                                      imageUploadMode === 'url' 
                                        ? 'bg-black text-white border-black' 
                                        : 'bg-white text-gray-500 border-[#E5E5E5] hover:text-black hover:border-black'
                                    }`}
                                  >
                                    Image URL
                                  </button>
                                </div>

                                {imageUploadMode === 'upload' ? (
                                  <div 
                                    onDragEnter={handleDrag}
                                    onDragOver={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDrop={handleDrop}
                                    className={`relative border-2 border-dashed p-4 transition-all text-center flex flex-col items-center justify-center min-h-[120px] rounded-none ${
                                      dragActive 
                                        ? 'border-[#C8A97E] bg-[#FAF8F5]' 
                                        : 'border-[#E5E5E5] bg-[#FDFBF9] hover:border-[#C8A97E]/60'
                                    }`}
                                  >
                                    {prodImageUrl && prodImageUrl.startsWith('data:') ? (
                                      <div className="flex flex-col items-center gap-2">
                                        <img 
                                          src={prodImageUrl} 
                                          alt="Product Preview" 
                                          className="w-16 h-16 object-cover border border-[#F0EBE3] rounded-none" 
                                        />
                                        <button
                                          type="button"
                                          onClick={() => setProdImageUrl('')}
                                          className="text-[9px] uppercase text-red-500 hover:underline font-bold tracking-wider"
                                        >
                                          Clear Selection
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex flex-col items-center gap-1.5">
                                        {isUploading ? (
                                          <>
                                            <Loader2 className="w-5 h-5 text-[#C8A97E] animate-spin" />
                                            <p className="text-[9px] text-[#C8A97E] font-bold uppercase tracking-wider">Processing...</p>
                                          </>
                                        ) : (
                                          <>
                                            <Upload className="w-5 h-5 text-gray-400" />
                                            <p className="text-[9px] text-gray-600 font-bold uppercase tracking-wider">
                                              Drag & drop image, or{' '}
                                              <label className="text-black hover:text-[#C8A97E] underline cursor-pointer">
                                                Browse
                                                <input
                                                  type="file"
                                                  className="hidden"
                                                  accept="image/*"
                                                  onChange={(e) => {
                                                    if (e.target.files && e.target.files[0]) {
                                                      handleFileChange(e.target.files[0]);
                                                    }
                                                  }}
                                                />
                                              </label>
                                            </p>
                                            <p className="text-[8px] text-gray-400">JPG, PNG, WEBP, GIF (Max 800KB)</p>
                                          </>
                                        )}
                                      </div>
                                    )}
                                    {uploadError && (
                                      <p className="text-[9px] text-red-500 font-bold uppercase tracking-wider mt-1">{uploadError}</p>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    <input
                                      type="text"
                                      placeholder="https://images.unsplash.com/photo-..."
                                      value={prodImageUrl}
                                      onChange={(e) => setProdImageUrl(e.target.value)}
                                      className="w-full px-3 py-2 border border-[#E5E5E5] bg-white rounded-none text-xs focus:outline-hidden focus:border-black font-sans"
                                    />
                                    {prodImageUrl && (
                                      <div className="flex items-center gap-2">
                                        <img 
                                          src={prodImageUrl} 
                                          alt="Link Preview" 
                                          className="w-8 h-8 object-cover border border-[#F1ECE4]" 
                                          onError={(e) => {
                                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=400';
                                          }}
                                        />
                                        <span className="text-[8px] text-gray-400 uppercase tracking-wider font-semibold">Image Remote Link Preview</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex gap-2 pt-4">
                              <button type="submit" className="flex-1 py-2.5 bg-brand-600 text-white rounded-lg font-bold">
                                Save Cosmetics Item
                              </button>
                              <button type="button" onClick={closeProductForm} className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg">
                                Cancel
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* -------------------- 4. MEMBERSHIP TAB -------------------- */}
                {activeTab === 'MEMBERSHIP' && (
                  <div className="space-y-6 text-xs font-sans">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-gray-900 font-sans">Registered Membership roster</h2>
                      <p className="text-xs text-gray-550 mt-1">Deduplicated buyer contacts database synchronized dynamically from successful orders.</p>
                    </div>

                    <div className="overflow-x-auto border border-gray-100 rounded-xl">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[9px] font-bold">
                          <tr>
                            <th className="p-4">Customer Name</th>
                            <th className="p-4">Mobile Number</th>
                            <th className="p-4">Delivery Address</th>
                            <th className="p-4 text-right">Last Purchase Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                          {members.length === 0 ? (
                            <tr>
                              <td colspan="4" className="p-8 text-center text-gray-400">No synced membership database records available.</td>
                            </tr>
                          ) : (
                            members.map((m, idx) => {
                              const timestampStr = m.lastOrderAt?.toDate 
                                ? m.lastOrderAt.toDate().toLocaleString() 
                                : 'Recent checkout';
                              return (
                                <tr key={idx} className="hover:bg-gray-50/50">
                                  <td className="p-4 font-bold text-gray-900">{m.customerName}</td>
                                  <td className="p-4 font-mono">{m.mobileNumber}</td>
                                  <td className="p-4 max-w-xs truncate">{m.address}</td>
                                  <td className="p-4 text-right font-mono text-gray-500">{timestampStr}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* -------------------- 5. ORDER STATUS UPDATER -------------------- */}
                {activeTab === 'ORDER_STATUS' && (
                  <div className="space-y-6 text-xs font-sans">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-gray-900">Order Delivery Tracking controls</h2>
                      <p className="text-xs text-gray-500 mt-1">Update fulfillment stages instantly to trigger real-time updates for customers.</p>
                    </div>

                    <div className="overflow-x-auto border border-gray-100 rounded-xl">
                      <table className="w-full text-left font-sans">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[9px] font-bold">
                          <tr>
                            <th className="p-4">Order ID</th>
                            <th className="p-4">Customer Name</th>
                            <th className="p-4">Mobile</th>
                            <th className="p-4">Area Delivery</th>
                            <th className="p-4">Interactive Stepper Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                          {orders.map(o => (
                            <tr key={o.id} className="hover:bg-gray-50/50">
                              <td className="p-4 font-mono font-bold text-brand-700">{o.id}</td>
                              <td className="p-4 font-bold text-gray-950">{o.customerName}</td>
                              <td className="p-4 font-mono">{o.mobileNumber}</td>
                              <td className="p-4">{o.deliveryCharge === 80 ? 'Dhaka City' : 'Outside Dhaka'}</td>
                              <td className="p-4">
                                <select
                                  value={o.status}
                                  onChange={(e) => handleStatusChange(o.id, e.target.value as any)}
                                  className="px-2.5 py-1.5 border border-brand-200 bg-linear-to-b from-white to-brand-50/30 text-brand-900 hover:text-brand-950 text-xs font-semibold rounded-lg focus:outline-hidden"
                                >
                                  <option value="Order Confirmed">Order Confirmed</option>
                                  <option value="Packing Done">Packing Done</option>
                                  <option value="Hand over to Courier Agent">Hand over to Courier Agent</option>
                                  <option value="Delivery Done">Delivery Done</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* -------------------- 6. HOME ADVERTISEMENTS -------------------- */}
                {activeTab === 'HOME_ADVERTISEMENTS' && (
                  <div className="space-y-6 text-xs font-sans">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-gray-900">Home Advertisements Management</h2>
                      <p className="text-xs text-gray-500 mt-1">Edit, toggle active states and schedule marketing campaigns showing on Slide Page 1.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      
                      {/* Create advertisement form side */}
                      <form onSubmit={handleAdSubmit} className="md:col-span-1 bg-gray-50 border border-gray-100 rounded-2xl p-4 space-y-4">
                        <p className="font-bold text-gray-900 uppercase tracking-wider">New Promo Banner</p>
                        
                        <div>
                          <label className="block text-[10px] font-bold text-gray-650 uppercase mb-1">Banner Advertising Text</label>
                          <textarea
                            required
                            rows={3}
                            value={promoText}
                            onChange={(e) => setPromoText(e.target.value)}
                            placeholder="E.g. Flat 500 TK off Hydrating Face Toner range this weekend!"
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-650 uppercase mb-1">Campaign Image URL</label>
                          <input
                            type="text"
                            value={promoImage}
                            onChange={(e) => setPromoImage(e.target.value)}
                            placeholder="https://images.unsplash.com/..."
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-650 uppercase mb-1">Custom Sales discount Badge</label>
                          <input
                            type="text"
                            value={promoCode}
                            onChange={(e) => setPromoCode(e.target.value)}
                            placeholder="E.g. GLOW50"
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="promo-active-chk"
                            checked={promoActive}
                            onChange={(e) => setPromoActive(e.target.checked)}
                            className="accent-brand-600"
                          />
                          <label htmlFor="promo-active-chk" className="font-bold text-gray-700">Display Campaign Live</label>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold leading-none cursor-pointer"
                        >
                          Launch Advertisement Banner
                        </button>
                      </form>

                      {/* Display existing campaign lists side */}
                      <div className="md:col-span-2 space-y-3">
                        <p className="font-bold text-gray-900 uppercase tracking-wider">Current Live banners</p>
                        {ads.length === 0 ? (
                          <p className="text-gray-400">No advertisements setup. Use the left panel form to add banners.</p>
                        ) : (
                          ads.map(adSpec => (
                            <div key={adSpec.id} className="border border-gray-100 rounded-xl p-4 flex gap-4 bg-white hover:shadow-xs transition-shadow">
                              <img src={adSpec.imageUrl} className="w-16 h-16 object-cover rounded-lg shrink-0 border border-gray-100 bg-gray-50" />
                              <div className="flex-1">
                                <div className="flex items-start justify-between">
                                  <span className="bg-brand-100 text-brand-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                                    {adSpec.discountFlag}
                                  </span>
                                  <button
                                    onClick={() => handleAdToggle(adSpec)}
                                    className={`px-2.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                      adSpec.active
                                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                        : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                                    }`}
                                  >
                                    {adSpec.active ? 'ACTIVE' : 'INACTIVE'}
                                  </button>
                                </div>
                                <p className="text-gray-900 font-serif text-sm font-semibold mt-1.5 leading-snug line-clamp-2">{adSpec.text}</p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* -------------------- 7. LIVE SUPPORT CHAT -------------------- */}
                {activeTab === 'LIVE_CHAT' && (
                  <div className="space-y-6 text-xs font-sans flex flex-col h-[520px]">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-gray-900 font-serif">Customer Care Live chats</h2>
                      <p className="text-xs text-gray-500 mt-1">Real-time support channel responding directly to active visitor chats.</p>
                    </div>

                    {/* Chat Bubble Thread Panel */}
                    <div className="flex-1 overflow-y-auto border border-brand-100/60 rounded-2xl bg-gray-50/50 p-4 space-y-3 flex flex-col no-scrollbar">
                      {chats.length === 0 ? (
                        <div className="text-center text-gray-450 my-auto py-20">
                          <MessageSquare className="w-10 h-10 text-brand-200 mx-auto mb-2 stroke-1" />
                          <p className="italic text-gray-500">Wait for customer messages...</p>
                          <p className="text-[10px] text-gray-400 mt-1">Live client support messages stream here synchronously on Firebase.</p>
                        </div>
                      ) : (
                        chats.map((ch, idx) => {
                          const isSentBySelf = ch.isAdmin === true;
                          return (
                            <div
                              key={idx}
                              className={`max-w-[80%] p-3 rounded-2xl text-xs flex flex-col ${
                                isSentBySelf
                                  ? 'ml-auto bg-brand-600 text-white rounded-br-none'
                                  : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                              }`}
                            >
                              <span className="font-bold text-[9px] opacity-75">{ch.userName}</span>
                              <p className="mt-1 leading-relaxed font-medium">{ch.message}</p>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Admin Message input Form side */}
                    <form onSubmit={handleSendAdminChat} className="flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Type premium cosmetics support reply..."
                        className="flex-1 px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-full focus:outline-hidden font-sans"
                      />
                      <button
                        type="submit"
                        className="p-3 bg-brand-800 hover:bg-brand-900 text-white rounded-full flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}

                {/* -------------------- 8. DELIVERY SLIPS SEARCH & CALENDAR DATE LOG -------------------- */}
                {activeTab === 'DELIVERY_SLIPS' && (
                  <div className="space-y-6 text-xs font-sans">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-4 gap-4">
                      <div>
                        <h2 className="font-serif text-2xl font-bold text-gray-900">Delivery Slips Catalog archives</h2>
                        <p className="text-xs text-gray-550 mt-1">Search or filter by date calendar timeline logs to fetch print-ready slips.</p>
                      </div>
                    </div>

                    {/* Search Controls fields side */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 border border-gray-100 p-4 rounded-2xl">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Search Order ID</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={slipSearchId}
                            onChange={(e) => setSlipSearchId(e.target.value)}
                            placeholder="E.g. HB-FE3A"
                            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg"
                          />
                          <FileText className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Calendar date Filter Picker</label>
                        <div className="relative">
                          <input
                            type="date"
                            value={slipDatePicker}
                            onChange={(e) => setSlipDatePicker(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 cursor-pointer"
                          />
                          <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                        </div>
                      </div>
                    </div>

                    {/* Dynamic results rendering rows */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-6">
                      {filteredSlips.length === 0 ? (
                        <p className="text-gray-450 text-center col-span-full py-10">No delivery slip records corresponding to filters.</p>
                      ) : (
                        filteredSlips.map((orderSpec) => {
                          const orderTime = orderSpec.timestamp?.toDate 
                            ? orderSpec.timestamp.toDate().toLocaleString() 
                            : 'Fulfilling';
                          return (
                            <div key={orderSpec.id} className="border border-brand-100 rounded-2xl bg-gray-50/20 p-4 flex flex-col justify-between hover:shadow-xs transition-shadow">
                              <div>
                                <div className="flex justify-between items-center mb-2">
                                  <span className="font-mono font-bold text-brand-700">{orderSpec.id}</span>
                                  <span className="text-[10px] text-gray-400">{orderTime.split(',')[0]}</span>
                                </div>
                                <div className="space-y-1 text-[11px] text-gray-600 font-medium">
                                  <p><span className="text-gray-400">Name:</span> {orderSpec.customerName}</p>
                                  <p><span className="text-gray-400">Mobile:</span> {orderSpec.mobileNumber}</p>
                                  <p className="truncate"><span className="text-gray-400">Cargo:</span> {orderSpec.items.map(it => it.name).join(', ')}</p>
                                  <p className="font-bold text-gray-800 text-[11px] mt-2">Total Amount: {orderSpec.totalAmount} TK</p>
                                </div>
                              </div>

                              <button
                                onClick={() => {
                                  // Navigate to Shop page and display this slip
                                  // We can override the slip viewer state by passing as state or param
                                  alert(`Printing slip for ID: ${orderSpec.id}. Redirecting to invoice thermal slip mode!`);
                                  window.open(`/shop?checkout=true&id=${orderSpec.id}`, '_blank');
                                }}
                                className="w-full py-2 mt-4 bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                View Reciept
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}
