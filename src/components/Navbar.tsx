import { useState, FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Search, Menu, X, Trash2, ShieldCheck, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';

export default function Navbar() {
  const { cartItems, cartCount, cartTotal, removeFromCart, updateQuantity } = useCart();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const menuItems = [
    { title: 'Home', path: '/' },
    { title: 'Shop Products', path: '/shop' },
    { title: 'Track Order', path: '/track' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-brand-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center pr-4">
              <Link to="/" className="flex items-center gap-2">
                <span className="font-serif text-2xl tracking-tighter uppercase font-light italic text-[#1A1A1A]">
                  Hello Beautiful
                </span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-8">
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`font-sans py-2 text-[11px] uppercase tracking-widest font-semibold transition-all ${
                      isActive 
                        ? 'text-black border-b border-black' 
                        : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    {item.title}
                  </Link>
                );
              })}
              
              <Link
                to="/admin"
                className={`font-sans py-2 text-[11px] uppercase tracking-widest font-semibold transition-all flex items-center gap-1.5 ${
                  location.pathname === '/admin' 
                    ? 'text-black border-b border-black' 
                    : 'text-gray-500 hover:text-black'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-brand-500" />
                Admin {isAdmin && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>}
              </Link>
            </nav>

            {/* Search Bar / Right Actions */}
            <div className="flex items-center gap-4">
              
              <form onSubmit={handleSearchSubmit} className="hidden lg:flex items-center relative">
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-48 xl:w-64 pl-9 pr-4 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-full focus:outline-hidden focus:ring-1 focus:ring-brand-500 focus:bg-white transition-all font-sans"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5" />
              </form>

              {/* Shopping Bag Button */}
              <button 
                id="cart-btn"
                onClick={() => setIsCartOpen(true)}
                className="relative p-2.5 text-gray-700 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-5.5 h-5.5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-brand-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center animate-bounce">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 text-gray-600 hover:text-brand-600"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden bg-white border-t border-brand-100 overflow-hidden"
            >
              <div className="px-4 pt-2 pb-6 space-y-2">
                <form onSubmit={handleSearchSubmit} className="flex items-center relative mb-4">
                  <input
                    type="text"
                    placeholder="Search cosmetics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-brand-500"
                  />
                  <Search className="w-4 h-4 text-gray-400 absolute left-3" />
                </form>

                {menuItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-brand-600 hover:bg-brand-50"
                  >
                    {item.title}
                  </Link>
                ))}
                
                <Link
                  to="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-brand-600 hover:bg-brand-50 flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Dashboard
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Persistence Shopping Bag Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black z-50"
            />

            {/* Sliding Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col h-full border-l border-brand-100"
            >
              {/* Cart Header */}
              <div className="p-6 border-b border-brand-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-brand-600" />
                  <h2 className="font-serif text-lg font-bold tracking-tight text-gray-900">Your Shopping Bag</h2>
                  <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full font-medium">
                    {cartCount} {cartCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <button 
                  onClick={() => setIsCartOpen(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cart Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
                {cartItems.length === 0 ? (
                  <div className="text-center py-20">
                    <ShoppingBag className="w-16 h-16 text-brand-200 mx-auto mb-4 stroke-1" />
                    <p className="font-serif text-lg text-gray-500 italic">Your bag is empty.</p>
                    <p className="text-xs text-gray-400 mt-1">Add exquisite skincare & makeover essentials to get started.</p>
                    <button
                      onClick={() => {
                        setIsCartOpen(false);
                        navigate('/shop');
                      }}
                      className="mt-6 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-medium text-xs tracking-wider uppercase rounded-full shadow-sm transition-all cursor-pointer"
                    >
                      Exquisite Shop
                    </button>
                  </div>
                ) : (
                  cartItems.map((item) => {
                    const originalPrice = item.product.sellingPrice;
                    const discount = item.product.discountOffer;
                    const currentPrice = originalPrice - discount;
                    return (
                      <div key={item.product.id} className="flex gap-4 p-3 bg-brand-50/50 rounded-xl border border-brand-100/30 transition-all hover:bg-brand-50">
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-20 h-20 bg-white object-cover border border-brand-100/50 rounded-lg shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 font-sans">{item.product.name}</h3>
                              <button 
                                onClick={() => removeFromCart(item.product.id!)}
                                className="text-gray-400 hover:text-red-500 p-0.5 rounded transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <span className="text-[10px] text-brand-600 font-semibold tracking-widest uppercase bg-brand-100/50 px-1.5 py-0.5 rounded">
                              {item.product.category}
                            </span>
                          </div>

                          <div className="flex items-center justify-between mt-2">
                            {/* Quantity Controls */}
                            <div className="flex items-center border border-brand-200 rounded-full bg-white px-2 py-0.5">
                              <button 
                                onClick={() => updateQuantity(item.product.id!, item.quantity - 1)}
                                className="px-1.5 text-xs text-gray-500 hover:text-brand-600 font-bold"
                              >
                                -
                              </button>
                              <span className="px-2 text-xs font-semibold text-gray-800">{item.quantity}</span>
                              <button 
                                onClick={() => {
                                  if (item.quantity < item.product.stock) {
                                    updateQuantity(item.product.id!, item.quantity + 1);
                                  }
                                }}
                                disabled={item.quantity >= item.product.stock}
                                className={`px-1.5 text-xs font-bold ${
                                  item.quantity >= item.product.stock ? 'text-gray-300' : 'text-gray-500 hover:text-brand-600'
                                }`}
                              >
                                +
                              </button>
                            </div>

                            {/* Price */}
                            <div className="text-right">
                              {discount > 0 ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs text-gray-400 line-through">{originalPrice} TK</span>
                                  <span className="text-sm font-bold text-brand-700">{currentPrice * item.quantity} TK</span>
                                </div>
                              ) : (
                                <span className="text-sm font-bold text-gray-800">{originalPrice * item.quantity} TK</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Cart Footer */}
              {cartItems.length > 0 && (
                <div className="p-6 border-t border-brand-100 bg-linear-to-b from-white to-brand-50/50">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-sm text-gray-500 font-medium">Subtotal</span>
                    <span className="text-xl font-bold text-brand-800">{cartTotal} TK</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mb-6 leading-relaxed">
                    Taxes calculated at checkout. Free shipping inside and outside Dhaka based on specific promo codes.
                  </p>
                  
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate('/shop?checkout=true');
                    }}
                    className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm tracking-widest uppercase rounded-full shadow-lg hover:shadow-brand-300 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
