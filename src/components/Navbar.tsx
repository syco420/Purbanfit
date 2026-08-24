import React from "react";
import { motion } from "framer-motion";
import { Menu, ShoppingBag, User as UserIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface NavbarProps {
  cartCount: number;
  onOpenMenu: () => void;
  isLoggedIn: boolean;
  settings?: Record<string, string>;
}

const Navbar: React.FC<NavbarProps> = ({ cartCount, onOpenMenu, isLoggedIn, settings }) => {
  const siteName = settings?.site_name || "SoulThread";
  const siteTagline = settings?.site_tagline || "Wear Your Soul";
  const siteLogo = settings?.site_logo || settings?.logo || "https://storage.googleapis.com/file-extract.appspot.com/ais-dev-cvtpserm26cqodubtwonf6-73278674999.asia-southeast1.run.app/input_file_0.png";

  return (
    <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <div className="flex items-center gap-12">
            <Link to="/" className="flex items-center gap-4 group">
              <div className="w-14 h-14 rounded-full overflow-hidden bg-black flex items-center justify-center border-2 border-gold group-hover:scale-105 transition-transform shadow-lg shadow-gold/20 flex-shrink-0">
                <img 
                  src={siteLogo} 
                  alt={`${siteName} Logo`} 
                  className="w-full h-full object-contain p-1"
                  onError={(e) => {
                    e.currentTarget.src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=100&q=80";
                  }}
                />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tighter italic text-black leading-none">{siteName}</span>
                <span className="text-[8px] font-black uppercase tracking-[0.4em] text-gold mt-1">{siteTagline}</span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative group">
              <Link 
                to="/account"
                className="p-2 hover:bg-slate-100 rounded-full transition-colors group relative block"
              >
                <UserIcon className={`w-6 h-6 group-hover:scale-110 transition-transform ${isLoggedIn ? 'text-gold' : 'text-black'}`} />
                {isLoggedIn && <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white" />}
              </Link>
              
              {!isLoggedIn && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                  <Link to="/account" className="block px-6 py-3 text-[10px] font-black uppercase tracking-widest text-black hover:bg-slate-50">
                    Create Account
                  </Link>
                </div>
              )}
            </div>
            
            <Link 
              to="/cart"
              className="relative p-2 hover:bg-slate-100 rounded-full transition-colors group"
            >
              <ShoppingBag className="w-6 h-6 group-hover:scale-110 transition-transform text-black" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-gold text-black text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full shadow-sm">
                  {cartCount}
                </span>
              )}
            </Link>
            <button 
              onClick={onOpenMenu}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <Menu className="w-6 h-6 text-black" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
