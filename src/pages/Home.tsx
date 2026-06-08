import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getHomeAdvertisements, getProducts, seedDefaultData } from '../firebase/services';
import { HomeAdvertisement, Product } from '../types';
import { ArrowRight, Sparkles, Shield, RefreshCw, Truck, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Home() {
  const navigate = useNavigate();
  const [ads, setAds] = useState<HomeAdvertisement[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        
        const advertisements = await getHomeAdvertisements();
        setAds(advertisements.filter(a => a.active));
        
        const productsList = await getProducts();
        // Take a few top products as featured
        setFeaturedProducts(productsList.slice(0, 4));
      } catch (err) {
        console.error("Error loading home page content:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Slide transition handlers
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev === ads.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? ads.length - 1 : prev - 1));
  };

  // Auto play slides
  useEffect(() => {
    if (ads.length <= 1) return;
    const interval = setInterval(nextSlide, 8000);
    return () => clearInterval(interval);
  }, [ads.length]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
        <p className="font-serif italic text-sm text-gray-500">Loading Hello Beautiful experiences...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F7]">
      
      {/* 1. Dynamic Hero Slideshow */}
      <section className="relative overflow-hidden h-[540px] md:h-[640px] bg-brand-50 border-b border-brand-100">
        <AnimatePresence mode="wait">
          {ads.length > 0 ? (
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 w-full h-full flex flex-col md:flex-row items-center"
            >
              {/* Left Side: Editorial Typography Ads text */}
              <div className="flex-1 p-8 sm:p-12 md:p-20 flex flex-col justify-center text-left max-w-2xl z-10">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] text-[#C8A97E] border-l-2 border-[#C8A97E] pl-3 w-fit mb-4 font-bold">
                  <Sparkles className="w-3 h-3 text-[#C8A97E]" />
                  Editorial Special
                </span>
                
                <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-light tracking-tight text-gray-900 leading-[1.1] mb-5 italic">
                  {ads[currentSlide].text}
                </h1>

                {ads[currentSlide].discountFlag && (
                  <p className="font-mono text-xs tracking-wider text-gray-600 mb-6 bg-[#FDFBF9] border border-[#F0EBE3] px-3 py-1.5 rounded-none w-fit">
                    PROMO CODE: <span className="font-bold text-black">{ads[currentSlide].discountFlag}</span>
                  </p>
                )}

                <button
                  onClick={() => navigate('/shop')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-black hover:bg-[#C8A97E] text-white font-medium text-[11px] tracking-widest uppercase transition-all duration-300 w-fit cursor-pointer"
                >
                  Shop the Collection
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Right Side: Advertisement Visual Image */}
              <div className="relative flex-1 w-full h-1/2 md:h-full overflow-hidden">
                <div className="absolute inset-0 bg-linear-to-r from-brand-50 via-brand-50/10 to-transparent z-1" />
                <img
                  src={ads[currentSlide].imageUrl}
                  alt="Cosmetic Promo Banner Ad"
                  className="w-full h-full object-cover select-none"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <h1 className="font-serif text-3xl font-bold text-gray-900">Custom Luxury Beauty Care</h1>
              <p className="text-sm text-gray-500 mt-2 max-w-sm">No ads are configured. Configure promotional banners in the Administration dashboard.</p>
              <button onClick={() => navigate('/admin')} className="mt-4 px-5 py-2 bg-brand-600 text-white rounded">Configure Banners</button>
            </div>
          )}
        </AnimatePresence>

        {/* Slide Controls */}
        {ads.length > 1 && (
          <div className="absolute bottom-8 left-8 sm:left-12 md:left-20 z-10 flex gap-2">
            <button
              onClick={prevSlide}
              className="p-2.5 rounded-full bg-white/80 hover:bg-white text-gray-800 shadow-xs backdrop-blur-xs cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextSlide}
              className="p-2.5 rounded-full bg-white/80 hover:bg-white text-gray-800 shadow-xs backdrop-blur-xs cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* 2. Value Propositions */}
      <section className="bg-white border-y border-[#F0EBE3] py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-[#FDFBF9] border border-[#F0EBE3] text-[#C8A97E]">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-widest font-bold text-gray-900 font-sans">Reliable Shipping</h3>
              <p className="text-xs text-gray-500 mt-1">Superfast courier agents inside (80 TK) & outside Dhaka (120 TK).</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 bg-[#FDFBF9] border border-[#F0EBE3] text-[#C8A97E]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-widest font-bold text-gray-900 font-sans">100% Authentic Brands</h3>
              <p className="text-xs text-gray-500 mt-1">Direct from leading Korean, European & United States labs.</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 bg-[#FDFBF9] border border-[#F0EBE3] text-[#C8A97E]">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-widest font-bold text-gray-900 font-sans">Hassle Free Return</h3>
              <p className="text-xs text-gray-500 mt-1">Unopened cosmetics are covered under a friendly 7-day guarantee.</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 bg-[#FDFBF9] border border-[#F0EBE3] text-[#C8A97E]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-widest font-bold text-gray-900 font-sans">Modern Dermatics</h3>
              <p className="text-xs text-gray-500 mt-1">Formulated to hydrate your skin barriers with total clean care.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Products Grid */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-16 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#C8A97E] mb-2 block">The Collection</span>
            <h2 className="font-serif text-3xl md:text-4xl font-light italic text-gray-900 tracking-tight">Featured Essentials</h2>
          </div>
          <Link
            to="/shop"
            className="group inline-flex items-center gap-1.5 text-[10px] font-bold text-[#1A1A1A] hover:text-[#C8A97E] tracking-[0.2em] uppercase mt-4 md:mt-0 pb-1 border-b border-black/10 hover:border-[#C8A97E]/30 transition-all"
          >
            Explore all products
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {featuredProducts.map((p) => {
            const originalPrice = p.sellingPrice;
            const discount = p.discountOffer;
            const finalPrice = originalPrice - discount;
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="group relative bg-[#FDFBF9] border border-[#F0EBE3] p-4 flex flex-col justify-between rounded-none shadow-none hover:border-[#C8A97E]/40 transition-all"
              >
                <div>
                  <div className="relative aspect-square overflow-hidden bg-[#E5D3C8] mb-4">
                    {discount > 0 && (
                      <span className="absolute top-2 left-2 bg-black text-white text-[8px] font-bold tracking-widest uppercase px-2 py-1 z-10">
                        -{discount} TK
                      </span>
                    )}
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-full h-full object-cover select-none group-hover:scale-102 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div>
                    <span className="text-[9px] text-[#C8A97E] font-bold tracking-widest uppercase">
                      {p.category}
                    </span>
                    <h3 className="text-xs uppercase tracking-widest font-bold text-[#1A1A1A] mt-1 line-clamp-1">{p.name}</h3>
                    
                    {/* Stock status indicator */}
                    <p className={`text-[9px] mt-1 uppercase tracking-wider font-semibold ${p.stock <= 0 ? 'text-red-500' : p.stock < 10 ? 'text-amber-600' : 'text-[#C8A97E]'}`}>
                      {p.stock <= 0 ? 'Out of Stock' : p.stock < 10 ? `Only ${p.stock} Left` : 'In Stock'}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#F0EBE3] flex items-center justify-between">
                  <div>
                    {discount > 0 ? (
                      <div className="flex flex-col">
                        <span className="text-[10px] text-gray-400 line-through leading-none">{originalPrice} TK</span>
                        <span className="text-sm font-bold text-black">{finalPrice} TK</span>
                      </div>
                    ) : (
                      <span className="text-sm font-bold text-black">{originalPrice} TK</span>
                    )}
                  </div>
                  
                  <button
                    onClick={() => navigate('/shop')}
                    className="bg-black hover:bg-[#C8A97E] text-white text-[10px] px-3.5 py-2 uppercase font-medium tracking-wider transition-all duration-300 rounded-none cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 4. Editorial Spotlights (Visual Assets) */}
      <section className="bg-[#1A1A1A] text-white py-24 px-4 md:px-8 relative overflow-hidden">
        {/* Subtle decorative background detail */}
        <div className="absolute top-12 left-0 w-2 h-24 bg-[#C8A97E]"></div>
        <div className="max-w-4xl mx-auto text-center z-10 relative">
          <span className="text-[10px] font-bold tracking-[0.25em] uppercase text-[#C8A97E]">Clean & Vegan Aesthetics</span>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light italic mt-3 mb-6">Hello Beautiful Lifestyle</h2>
          <p className="text-sm md:text-base text-gray-300 leading-relaxed max-w-2xl mx-auto mb-10 font-light">
            We curate clinical products aimed at skin health. Our formulations focus solely on hydrating moisture barriers, ensuring a luminous shine, soft texture, and youthful renewal. Discover your new beautiful today.
          </p>
          <button
            onClick={() => navigate('/shop')}
            className="px-8 py-3.5 bg-white hover:bg-[#C8A97E] text-black hover:text-white font-medium text-[11px] tracking-widest uppercase transition-all duration-300 rounded-none cursor-pointer"
          >
            Shop Now
          </button>
        </div>
      </section>
    </div>
  );
}
