import { useState, useEffect, useRef, FormEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getProducts, placeOrder, seedDefaultData, listenToProducts } from '../firebase/services';
import { Product, Order } from '../types';
import { useCart } from '../context/CartContext';
import { Search, ShoppingCart, Info, Printer, Sparkles, CheckCircle2, ChevronRight, MapPin, Phone, CreditCard, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { cartItems, cartCount, cartTotal, addToCart, clearCart } = useCart();

  // Selected state
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutCompleteOrder, setCheckoutCompleteOrder] = useState<Order | null>(null);

  // Form Fields
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'Bkash' | 'Nagad'>('Cash on Delivery');
  const [deliveryArea, setDeliveryArea] = useState<'inside' | 'outside'>('inside');
  const [formError, setFormError] = useState('');

  // Read search or category queries from URL
  const activeCategory = searchParams.get('category') || 'All Products';
  const keywordQuery = searchParams.get('search') || '';
  const isCheckoutMode = searchParams.get('checkout') === 'true';

  // Load products list from database in real-time
  useEffect(() => {
    setLoading(true);
    const unsubscribe = listenToProducts((p) => {
      setProducts(p);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleCategorySelect = (category: string) => {
    const params = new URLSearchParams(searchParams);
    if (category === 'All Products') {
      params.delete('category');
    } else {
      params.set('category', category);
    }
    params.delete('checkout'); // close checkout on filter change
    setSearchParams(params);
  };

  const handleSearchChange = (val: string) => {
    const params = new URLSearchParams(searchParams);
    if (val) {
      params.set('search', val);
    } else {
      params.delete('search');
    }
    setSearchParams(params);
  };

  // Filter products based on Sidebar and keywordSearch
  // Dynamically extract categories from all products in the database so custom categories also appear in the sidebar filter
  const dynamicCategories: string[] = Array.from(new Set(products.map(p => p.category).filter(Boolean))) as string[];
  const defaultCategories: string[] = ["Face Care", "Body Care", "Eye Care", "Makeover"];
  const categories: string[] = ["All Products", ...Array.from(new Set([...defaultCategories, ...dynamicCategories]))] as string[];
  
  const filteredProducts = products.filter(p => {
    const matchesCategory = activeCategory === 'All Products' || p.category === activeCategory;
    const matchesKeyword = p.name.toLowerCase().includes(keywordQuery.toLowerCase()) || 
                           p.category.toLowerCase().includes(keywordQuery.toLowerCase());
    return matchesCategory && matchesKeyword;
  });

  // Handle Order Submit Checkout
  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customerName.trim() || !address.trim() || !mobileNumber.trim()) {
      setFormError('Please enter all required customer details.');
      return;
    }

    if (cartItems.length === 0) {
      setFormError('Your shopping bag is empty.');
      return;
    }

    // Mobile number simple validation (e.g., standard BD mobile format triggers)
    if (mobileNumber.length < 11) {
      setFormError('Please enter a valid mobile number (at least 11 digits).');
      return;
    }

    try {
      setSubmittingOrder(true);
      
      // Calculate delivery and totals
      const deliveryCharge = deliveryArea === 'inside' ? 80 : 120;
      const finalTotalAmount = cartTotal + deliveryCharge;

      // Generate Unique Order ID (HB- followed by 6 random alphanumeric characters)
      const randomAlphanumeric = Math.random().toString(36).substring(2, 8).toUpperCase();
      const generatedOrderId = `HB-${randomAlphanumeric}`;

      const orderPayload: Order = {
        id: generatedOrderId,
        customerName: customerName.trim(),
        address: address.trim(),
        mobileNumber: mobileNumber.trim(),
        paymentMethod,
        deliveryCharge,
        items: cartItems.map(item => ({
          productId: item.product.id!,
          name: item.product.name,
          category: item.product.category,
          price: item.product.sellingPrice - item.product.discountOffer,
          quantity: item.quantity
        })),
        totalAmount: finalTotalAmount,
        status: "Order Confirmed",
        timestamp: null // populated as serverTimestamp inside service
      };

      // Push to Firestore
      const resultId = await placeOrder(orderPayload);
      
      if (resultId) {
        // Build receipt state manually since serverTimestamp is blank temporarily on client
        setCheckoutCompleteOrder({
          ...orderPayload,
          timestamp: { toDate: () => new Date() } // temporary client preview timestamp
        });
        clearCart();
        // Clear forms
        setCustomerName('');
        setAddress('');
        setMobileNumber('');
      } else {
        setFormError('An error occurred while creating your e-commerce order. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setFormError('Failed to process transaction. Check configuration rules.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const executeReceiptPrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
        <p className="font-serif italic text-sm text-gray-500">Curating elegant beauty options...</p>
      </div>
    );
  }

  // Render printable receipts
  if (checkoutCompleteOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-brand-100 rounded-3xl p-8 sm:p-12 shadow-sm flex flex-col items-center">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full mb-6">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-gray-900 tracking-tight">Order Placed Successfully!</h2>
          <p className="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
            Thank you for shopping with Hello Beautiful. Your order <span className="font-bold text-brand-600 font-mono">{checkoutCompleteOrder.id}</span> has been synced with database records.
          </p>

          {/* On-screen slip preview */}
          <div className="w-full mt-8 border-t border-dashed border-gray-200 pt-8">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-3">Thermal Delivery Slip</p>
            
            {/* 2.50in Receipt Box Area targeting print-area className */}
            <div className="print-area mx-auto bg-gray-50 border border-gray-200 rounded-lg p-5 text-left font-mono text-[11px] text-gray-800 leading-tight select-none max-w-[280px]">
              <div className="text-center mb-4">
                <p className="font-serif text-sm font-bold tracking-tight text-gray-900">Hello Beautiful</p>
                <p className="text-[9px] text-gray-400 italic">Premium Dermatics</p>
                <p className="mt-2 text-gray-500 font-mono text-[9px]">-----------------------------</p>
              </div>

              <div className="space-y-1">
                <p><span className="font-bold">Slip No:</span> {checkoutCompleteOrder.id}</p>
                <p><span className="font-bold">Date:</span> {new Date().toLocaleString()}</p>
                <p><span className="font-bold">Name:</span> {checkoutCompleteOrder.customerName}</p>
                <p><span className="font-bold">Mobile:</span> {checkoutCompleteOrder.mobileNumber}</p>
                <p className="line-clamp-2"><span className="font-bold">Address:</span> {checkoutCompleteOrder.address}</p>
                <p><span className="font-bold">Area:</span> {checkoutCompleteOrder.deliveryCharge === 80 ? 'Inside Dhaka City' : 'Outside Dhaka City'}</p>
                <p><span className="font-bold">Payment:</span> {checkoutCompleteOrder.paymentMethod}</p>
              </div>

              <p className="mt-3 text-gray-500">-----------------------------</p>
              <table className="w-full text-left my-2 text-[10px]">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="font-bold py-1">Item</th>
                    <th className="font-bold py-1 text-center">Qty</th>
                    <th className="font-bold py-1 text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {checkoutCompleteOrder.items.map((item, idx) => (
                    <tr key={idx} className="border-b border-gray-50">
                      <td className="py-1 max-w-[120px] truncate">{item.name}</td>
                      <td className="py-1 text-center">{item.quantity}</td>
                      <td className="py-1 text-right">{item.price * item.quantity} TK</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 pt-2 border-t border-gray-200 text-right">
                <p>Delivery: {checkoutCompleteOrder.deliveryCharge} TK</p>
                <p className="font-bold text-xs text-brand-800">Total: {checkoutCompleteOrder.totalAmount} TK</p>
              </div>

              <div className="text-center mt-4">
                <p className="text-[8px] text-gray-400">Order tracking: /track?id={checkoutCompleteOrder.id}</p>
                <p className="text-[10px] italic font-semibold text-gray-600 mt-2">✨ Stay Beautiful ✨</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full mt-8">
            <button
              onClick={executeReceiptPrint}
              className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold uppercase tracking-wider rounded-full flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
            >
              <Printer className="w-4 h-4" />
              Print slips (2.50&quot;)
            </button>
            <button
              onClick={() => {
                setCheckoutCompleteOrder(null);
                const params = new URLSearchParams(searchParams);
                params.delete('checkout');
                setSearchParams(params);
              }}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold uppercase tracking-wider rounded-full transition-all cursor-pointer"
            >
              Back to Shop
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 min-h-screen">
      
      {/* 2. Checkout Flow Overlay Column Interface */}
      {isCheckoutMode ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-5xl mx-auto">
          {/* Checkout Info Progress heading */}
          <div className="lg:col-span-12 flex items-center gap-2 text-xs text-gray-500 font-semibold mb-2">
            <span className="hover:text-brand-600 cursor-pointer" onClick={() => {
              const params = new URLSearchParams(searchParams);
              params.delete('checkout');
              setSearchParams(params);
            }}>Shop</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-brand-600">Checkout Placements</span>
          </div>

          {/* Left: Input customer fields form */}
          <div className="lg:col-span-7 bg-white border border-brand-100 rounded-3xl p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 mb-6">
              <span className="bg-brand-50 text-brand-600 px-3 py-1 rounded-full text-xs font-bold">Step 1</span>
              <h2 className="font-serif text-xl font-bold tracking-tight text-gray-900">Delivery Information</h2>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5 flex items-center gap-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your first and last name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5 flex items-center gap-1">
                  Delivery Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Street name, holding number, area, city"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5 flex items-center gap-1">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-2.5 text-sm text-gray-400 font-bold">+880</span>
                  <input
                    type="tel"
                    required
                    placeholder="1XXXXXXXXX"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full pl-16 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2 flex items-center gap-1">
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { key: 'Cash on Delivery', icon: <Coins className="w-4 h-4" /> },
                    { key: 'Bkash', icon: <CreditCard className="w-4 h-4 text-brand-600" /> },
                    { key: 'Nagad', icon: <CreditCard className="w-4 h-4 text-amber-500" /> }
                  ].map((pVal) => (
                    <button
                      key={pVal.key}
                      type="button"
                      onClick={() => setPaymentMethod(pVal.key as any)}
                      className={`flex flex-col items-center justify-center p-3 border rounded-xl text-left font-sans transition-all cursor-pointer ${
                        paymentMethod === pVal.key
                          ? 'border-brand-500 bg-brand-50/50 text-brand-700 shadow-xs'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {pVal.icon}
                      <span className="text-[10px] font-bold mt-1">{pVal.key}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2 flex items-center gap-1">
                  Delivery Destination
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryArea('inside')}
                    className={`p-3.5 border rounded-xl text-left flex items-start gap-2.5 font-sans transition-all cursor-pointer ${
                      deliveryArea === 'inside'
                        ? 'border-brand-500 bg-brand-50/50'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      checked={deliveryArea === 'inside'}
                      onChange={() => {}}
                      className="mt-0.5 accent-brand-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900">Inside Dhaka City</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Charge: 80 TK</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryArea('outside')}
                    className={`p-3.5 border rounded-xl text-left flex items-start gap-2.5 font-sans transition-all cursor-pointer ${
                      deliveryArea === 'outside'
                        ? 'border-brand-500 bg-brand-50/50'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      checked={deliveryArea === 'outside'}
                      onChange={() => {}}
                      className="mt-0.5 accent-brand-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900">Outside Dhaka City</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Charge: 120 TK</p>
                    </div>
                  </button>
                </div>
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingOrder}
                className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-medium text-xs tracking-widest uppercase rounded-full shadow-lg hover:shadow-brand-300 transition-all cursor-pointer flex items-center justify-center gap-2 mt-4"
              >
                {submittingOrder ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  'Place Order & Generate Slip'
                )}
              </button>
            </form>
          </div>

          {/* Right: Items and Recalculating totals list */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-brand-100 rounded-3xl p-6 shadow-xs">
              <h3 className="font-serif text-lg font-bold text-gray-950 mb-4 tracking-tight">Checkout Order Summary</h3>
              
              <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto pr-1 no-scrollbar space-y-1">
                {cartItems.map((item) => {
                  const finalPrice = item.product.sellingPrice - item.product.discountOffer;
                  return (
                    <div key={item.product.id} className="py-3 flex items-center gap-3">
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        className="w-12 h-12 rounded-lg object-cover bg-gray-50 border border-gray-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-900 truncate">{item.product.name}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Qty: {item.quantity} × {finalPrice} TK</p>
                      </div>
                      <span className="text-xs font-bold text-gray-900">{finalPrice * item.quantity} TK</span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-gray-100 mt-4 pt-4 space-y-2">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Cart Subtotal</span>
                  <span>{cartTotal} TK</span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Delivery Charge</span>
                  <span>{deliveryArea === 'inside' ? 80 : 120} TK</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-gray-900 border-t border-gray-50 pt-3">
                  <span>Recalculating Total</span>
                  <span className="text-brand-800 text-base">{cartTotal + (deliveryArea === 'inside' ? 80 : 120)} TK</span>
                </div>
              </div>
            </div>

            <div className="bg-brand-50 border border-brand-100/50 rounded-2xl p-4 flex gap-3 text-xs text-brand-800 leading-relaxed">
              <Info className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">BD Post Staging Area</p>
                <p className="text-[11px] text-brand-700/80 mt-1">
                  Upon clicking complete checkout, your order will generate a 2.5&quot; slip ready for immediate print labels.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* 3. Shop Products Standard Grid Mode */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Header Banner Section */}
          <div className="lg:col-span-4 flex items-center justify-between border-b border-[#F0EBE3] pb-6">
            <div>
              <h1 className="font-serif text-3xl font-light italic text-gray-900 tracking-tight">E-Commerce Boutique</h1>
              <p className="text-xs text-gray-500 mt-1">Exquisite cosmetics and organic beauty care regimens.</p>
            </div>
            {cartCount > 0 && (
              <button
                onClick={() => {
                  const params = new URLSearchParams(searchParams);
                  params.set('checkout', 'true');
                  setSearchParams(params);
                }}
                className="px-5 py-2.5 bg-black hover:bg-[#C8A97E] text-white rounded-none text-[11px] font-bold uppercase tracking-widest w-fit cursor-pointer transition-all duration-300"
              >
                Checkout Now
              </button>
            )}
          </div>

          {/* Left Grid Sidebar filters & input */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-[#FDFBF9] border border-[#F0EBE3] rounded-none p-6 shadow-none min-h-[300px]">
              
              {/* Search text box */}
              <div className="mb-6">
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 mb-2">Search Catalog</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Filter products..."
                    value={keywordQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-[#E5E5E5] rounded-none focus:outline-hidden focus:ring-0 focus:border-black font-sans"
                  />
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                </div>
              </div>

              {/* Category list buttons */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-700 mb-3">Categories</label>
                <div className="flex flex-col gap-1.5">
                  {categories.map((catSpec) => {
                    const isActive = activeCategory === catSpec;
                    return (
                      <button
                        key={catSpec}
                        onClick={() => handleCategorySelect(catSpec)}
                        className={`w-full text-left px-4 py-2.5 text-[10px] uppercase tracking-widest font-semibold transition-all flex items-center justify-between cursor-pointer rounded-none ${
                          isActive
                            ? 'bg-black text-white font-bold'
                            : 'text-gray-600 hover:bg-[#F0EBE3]/40'
                        }`}
                      >
                        {catSpec}
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Section catalog grid lists */}
          <div className="lg:col-span-3">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-20 bg-[#FDFBF9] border border-[#F0EBE3] p-8">
                <ShoppingCart className="w-12 h-12 text-[#C8A97E] mx-auto mb-4 stroke-1" />
                <p className="font-serif text-lg text-gray-500 italic">No matches in boutique.</p>
                <p className="text-xs text-gray-400 mt-2">Try looking into other skincare or makeup categories.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((p) => {
                  const originalPrice = p.sellingPrice;
                  const discountOffer = p.discountOffer;
                  const activePrice = originalPrice - discountOffer;
                  
                  return (
                    <motion.div
                      layout
                      key={p.id}
                      className="group bg-[#FDFBF9] border border-[#F0EBE3] p-4 flex flex-col justify-between rounded-none shadow-none hover:border-[#C8A97E]/40 transition-all"
                    >
                      <div>
                        {/* Upper image and badge area */}
                        <div className="relative aspect-square bg-[#E5D3C8] overflow-hidden mb-4">
                          {discountOffer > 0 && (
                            <span className="absolute top-2 left-2 bg-black text-white text-[8px] font-bold tracking-widest px-2 py-1 z-10 uppercase">
                              -{discountOffer} TK
                            </span>
                          )}
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover select-none group-hover:scale-102 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Mid catalog texts info */}
                        <div>
                          <span className="text-[9px] text-[#C8A97E] font-bold tracking-widest uppercase">
                            {p.category}
                          </span>
                          <h3 className="text-xs uppercase tracking-widest font-bold text-[#1A1A1A] mt-1 line-clamp-2 h-9 leading-relaxed">{p.name}</h3>
                          
                          {/* Stock status indicator */}
                          <div className="mt-2">
                            <span className={`text-[9px] font-bold tracking-wider uppercase ${
                              p.stock <= 0 
                                ? 'text-red-500' 
                                : p.stock < 10 
                                  ? 'text-amber-600' 
                                  : 'text-[#C8A97E]'
                            }`}>
                              {p.stock <= 0 ? 'Out of Stock' : p.stock < 10 ? `Only ${p.stock} Left` : 'In Stock'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Add to cart bottom active column */}
                      <div className="pt-4 border-t border-[#F0EBE3] mt-4">
                        <div className="flex items-center justify-between">
                          <div>
                            {discountOffer > 0 ? (
                              <div className="flex flex-col">
                                <span className="text-[10px] text-gray-400 line-through leading-none mb-0.5">{originalPrice} TK</span>
                                <span className="text-sm font-bold text-black leading-none">{activePrice} TK</span>
                              </div>
                            ) : (
                              <span className="text-sm font-bold text-black leading-none">{originalPrice} TK</span>
                            )}
                          </div>

                          <button
                            id={`add-to-cart-${p.id}`}
                            onClick={() => addToCart(p)}
                            disabled={p.stock <= 0}
                            className={`px-3.5 py-2 uppercase text-[10px] font-bold tracking-wider transition-all duration-300 flex items-center gap-1.5 cursor-pointer rounded-none shadow-none ${
                              p.stock <= 0
                                ? 'bg-[#E5E5E5] text-gray-400 cursor-not-allowed'
                                : 'bg-black hover:bg-[#C8A97E] text-white'
                            }`}
                          >
                            <ShoppingCart className="w-3 h-3" />
                            Add
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
