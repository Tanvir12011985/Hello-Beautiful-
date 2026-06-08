import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import ChatWidget from './components/ChatWidget';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Track from './pages/Track';
import Admin from './pages/Admin';

import { Heart } from 'lucide-react';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <div className="flex flex-col min-h-screen bg-[#FAF8F7] text-[#332D2B]">
            
            {/* Nav Header stays sticky across all routes */}
            <Navbar />

            {/* Core routing systems viewports */}
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/track" element={<Track />} />
                <Route path="/admin" element={<Admin />} />
              </Routes>
            </main>

            {/* Premium, minimalist editorial footer */}
            <footer className="bg-white border-t border-brand-100 py-10 mt-auto font-sans">
              <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-brand-500 fill-brand-300" />
                  <span className="font-serif text-lg font-bold bg-linear-to-r from-brand-800 to-brand-600 bg-clip-text text-transparent">
                    Hello Beautiful
                  </span>
                  <span className="text-gray-300 text-xs ml-2">|</span>
                  <p className="text-[11px] text-gray-400 font-medium ml-2">© 2026 Premium Cosmetics and E-Commerce. All rights reserved.</p>
                </div>
                
                <div className="flex gap-4 text-[11px] font-medium text-gray-400">
                  <a href="#privacy" className="hover:text-brand-600 transition-colors">Privacy Charter</a>
                  <span>•</span>
                  <a href="#terms" className="hover:text-brand-600 transition-colors">Customer Guidelines</a>
                  <span>•</span>
                  <a href="#terms" className="hover:text-brand-600 transition-colors">Netlify Status</a>
                </div>
              </div>
            </footer>

            {/* Floating Live chat widget */}
            <ChatWidget />

          </div>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}
