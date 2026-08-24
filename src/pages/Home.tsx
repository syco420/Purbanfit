import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CATEGORIES } from "../data/products";
import ProductCard from "../components/ProductCard";
import { Product } from "../types";

interface HomeProps {
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  onQuickAdd: (product: Product) => void;
  products: Product[];
  isLoading: boolean;
  settings: Record<string, string>;
}

const Home: React.FC<HomeProps> = ({ selectedCategory, setSelectedCategory, onQuickAdd, products, isLoading, settings }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [currentBannerSlide, setCurrentBannerSlide] = useState(0);
  const magicalProducts = (products || []).filter(p => p.isMagical || p.is_magical);

  const bannerImages = useMemo(() => {
    if (settings.banner_images) {
      try {
        // Try parsing as JSON first
        const parsed = JSON.parse(settings.banner_images);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        // If not JSON, try comma separated
        return settings.banner_images.split(',').map(s => s.trim()).filter(s => s);
      }
    }
    return [settings.banner_image || "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1920&q=80"];
  }, [settings.banner_images, settings.banner_image]);

  useEffect(() => {
    if (settings.banner_slider_enabled === "true" && bannerImages.length > 1) {
      const interval = setInterval(() => {
        setCurrentBannerSlide(prev => (prev + 1) % bannerImages.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [bannerImages.length, settings.banner_slider_enabled]);

  useEffect(() => {
    if (magicalProducts.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % magicalProducts.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [magicalProducts.length]);

  const filteredProducts = useMemo(() => {
    return (products || []).filter(p => {
      return selectedCategory === "All" || p.category === selectedCategory;
    });
  }, [selectedCategory, products]);

  return (
    <div>
      {/* --- Hero Section --- */}
      <header className="pt-4 pb-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-[2.5rem] overflow-hidden bg-slate-900 h-[70vh] flex items-center">
            <AnimatePresence mode="wait">
              <motion.img 
                key={currentBannerSlide}
                initial={{ opacity: 0, scale: 1.1 }}
                animate={{ opacity: 0.6, scale: 1.05 }}
                exit={{ opacity: 0, scale: 1 }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
                src={bannerImages[currentBannerSlide]} 
                alt="Hero"
                className="absolute inset-0 w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </AnimatePresence>
            
            {settings.banner_slider_enabled === "true" && bannerImages.length > 1 && (
              <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex gap-3">
                {bannerImages.map((_, i) => (
                  <button 
                    key={i} 
                    onClick={() => setCurrentBannerSlide(i)}
                    className={`w-2 h-2 rounded-full transition-all duration-500 ${i === currentBannerSlide ? 'bg-gold w-8' : 'bg-white/30'}`} 
                  />
                ))}
              </div>
            )}

            <div className="relative z-10 px-8 md:px-20 w-full">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="max-w-3xl"
              >
                <div className="flex items-center gap-3 mb-8">
                  <div className="h-[1px] w-12 bg-gold/50" />
                  <span className="text-white/80 text-[10px] font-black tracking-[0.4em] uppercase">
                    {settings.hero_subtext || "Premium Soul T-Shirts"}
                  </span>
                </div>
                <h2 className="text-6xl md:text-[100px] font-bold text-white leading-[0.85] mb-10 tracking-tighter uppercase">
                  {settings.hero_text ? (
                    settings.hero_text.split(' ').map((word, i) => (
                      <span key={i}>
                        {word.toLowerCase() === 'soul' ? <span className="text-gold">Soul</span> : word}
                        {' '}
                        {i === 1 && <br />}
                      </span>
                    ))
                  ) : (
                    <>Wear Your <br /> <span className="text-gold">Soul</span></>
                  )}
                </h2>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8">
                  <button className="bg-gold text-black px-12 py-6 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-4 hover:scale-105 transition-all active:scale-95 group shadow-xl shadow-gold/20">
                    Explore Collection
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform text-black" />
                  </button>
                  <div className="flex items-center gap-4 text-white/60 text-xs font-black uppercase tracking-widest">
                    <span>100% Premium Cotton</span>
                    <div className="w-1 h-1 rounded-full bg-gold/40" />
                    <span>Artisanal Quality</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </header>

      {/* --- New Arrivals Section --- */}
      <section className="py-16 px-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-6 mb-12">
          <h3 className="text-4xl font-bold tracking-tight">New Arrivals</h3>
          <div className="h-[1px] flex-1 bg-gold/20" />
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-gold">Just Landed</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-10 md:gap-x-6 md:gap-y-12">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-4 animate-pulse">
                <div className="aspect-[3/4] bg-slate-100 rounded-2xl" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
              </div>
            ))
          ) : (
            (products || []).filter(p => p.is_new_arrival === 1).length > 0 ? (
              (products || []).filter(p => p.is_new_arrival === 1).map((product) => (
                <ProductCard key={product.id} product={product} onQuickAdd={onQuickAdd} />
              ))
            ) : (
              <div className="col-span-full py-12 text-center bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">New collection coming soon</p>
              </div>
            )
          )}
        </div>
      </section>

      {/* --- Product Grid --- */}
      <section className="py-16 px-4 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
          <div>
            <h3 className="text-4xl font-bold tracking-tight">{settings.curated_title || "Curated Apparel"}</h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex bg-slate-100 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
              <div className="flex gap-1">
                {CATEGORIES.map(cat => (
                  <button 
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${selectedCategory === cat ? 'bg-gold shadow-md text-black' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-10 md:gap-x-6 md:gap-y-12">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-4 animate-pulse">
                <div className="aspect-[3/4] bg-slate-100 rounded-2xl" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
                <div className="h-2 bg-slate-100 rounded w-1/2" />
              </div>
            ))
          ) : (
            filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onQuickAdd={onQuickAdd} />
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;
