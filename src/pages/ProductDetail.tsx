import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Truck, ShieldCheck, Info, ChevronRight, ArrowLeft } from "lucide-react";
import { SIZES } from "../data/products";
import { Product } from "../types";
import ProductCard from "../components/ProductCard";

interface ProductDetailProps {
  onAddToCart: (product: Product, size: string, color: string) => void;
  onPurchase: (product: Product, size: string, color: string) => void;
  onCategorySelect: (category: string) => void;
  products: Product[];
  isLoading: boolean;
}

const ProductDetail: React.FC<ProductDetailProps> = ({ onAddToCart, onPurchase, onCategorySelect, products, isLoading }) => {
  const { id } = useParams<{ id: string }>();
  const product = products.find(p => p.id === Number(id));
  
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [tempSize, setTempSize] = useState("");
  const [tempColor, setTempColor] = useState("");
  const [error, setError] = useState("");
  const [isAdded, setIsAdded] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.image);
      setTempColor(product.colors[0]);
      window.scrollTo(0, 0);
    }
  }, [product]);

  useEffect(() => {
    if (showSizeChart) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showSizeChart]);

  if (isLoading) {
    return (
      <div className="pt-40 px-4 max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-12 animate-pulse">
          <div className="lg:w-1/2 aspect-[3/4] bg-slate-100 rounded-[3rem]" />
          <div className="lg:w-1/2 space-y-8">
            <div className="h-10 bg-slate-100 rounded w-3/4" />
            <div className="h-6 bg-slate-100 rounded w-1/4" />
            <div className="h-32 bg-slate-100 rounded" />
            <div className="h-12 bg-slate-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return <div className="pt-40 text-center font-black uppercase tracking-widest text-slate-400">Product not found</div>;

  const allImages = product.images && product.images.length > 0 ? product.images : [product.image];
  const relatedProducts = (products || []).filter(p => p.category === product.category && p.id !== product.id).slice(0, 12);

  const handleAdd = () => {
    if (!tempSize) {
      setError("Please select a size");
      return;
    }
    onAddToCart(product, tempSize, tempColor);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 3000);
  };

  const handlePurchase = () => {
    if (!tempSize) {
      setError("Please select a size");
      return;
    }
    onPurchase(product, tempSize, tempColor);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Immersive Product Section */}
      <div className="flex flex-col lg:flex-row h-auto lg:h-[calc(100vh-80px)] overflow-hidden">
        {/* Left: Immersive Image */}
        <div className="lg:w-[45%] h-[75vh] lg:h-full relative bg-slate-50 group border-r border-slate-100">
          <Link to="/" className="absolute top-6 left-6 z-20 p-3 bg-white/90 backdrop-blur-md rounded-full shadow-lg hover:scale-110 transition-transform border border-slate-100">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <motion.img 
            key={selectedImage}
            initial={{ opacity: 0.8, scale: 1.01 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            src={selectedImage || undefined} 
            alt={product.name} 
            className="w-full h-full object-cover" 
          />
          
          <div className="absolute bottom-6 left-6 flex gap-2 overflow-x-auto no-scrollbar max-w-[calc(100%-3rem)]">
            {allImages.map((img, idx) => (
              <button 
                key={idx} 
                onClick={() => setSelectedImage(img)}
                className={`w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all ${selectedImage === img ? 'border-gold scale-95 shadow-lg shadow-gold/20' : 'border-transparent opacity-40 hover:opacity-100'}`}
              >
                <img src={img || undefined} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Ultra-Compact Details */}
        <div className="lg:w-[55%] h-full overflow-y-auto no-scrollbar p-6 lg:p-12 flex flex-col bg-white relative">
          <AnimatePresence>
            {showSizeChart && (
              <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-y-auto">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowSizeChart(false)}
                  className="absolute inset-0 bg-black/60 backdrop-blur-md"
                />
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="relative bg-white w-full max-w-sm rounded-[2.5rem] p-8 lg:p-12 shadow-2xl my-auto"
                >
                  <button onClick={() => setShowSizeChart(false)} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-black transition-colors group mb-8">
                    <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
                    Back
                  </button>
                  <h4 className="text-2xl font-black uppercase tracking-tighter text-black mb-2">USA Size Chart</h4>
                  <p className="text-[8px] text-slate-400 uppercase font-black mb-10 tracking-[0.3em]">Standard American Fit (Inches)</p>
                  <div className="space-y-6">
                    {[
                      { s: 'S', c: '21.5', l: '27.5' },
                      { s: 'M', c: '22.5', l: '28.5' },
                      { s: 'L', c: '23.5', l: '29.5' },
                      { s: 'XL', c: '24.5', l: '30.5' }
                    ].map(row => (
                      <div key={row.s} className="flex justify-between items-center border-b border-slate-50 pb-4">
                        <span className="text-xs font-black">{row.s}</span>
                        <div className="flex gap-8">
                          <div className="text-center">
                            <p className="text-[7px] text-slate-300 uppercase font-black">Chest</p>
                            <p className="text-[10px] font-bold">{row.c}"</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[7px] text-slate-300 uppercase font-black">Length</p>
                            <p className="text-[10px] font-bold">{row.l}"</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <button 
                    onClick={() => setShowSizeChart(false)} 
                    className="mt-12 w-full py-4 bg-black text-white rounded-xl flex items-center justify-center gap-3 font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-transform shadow-xl"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Close Size Chart
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          <div className="max-w-xs mx-auto w-full space-y-6">
            <div className="space-y-1">
              <Link 
                to="/" 
                onClick={() => onCategorySelect(product.category)}
                className="text-[7px] font-black uppercase tracking-[0.5em] text-indigo-500 hover:underline"
              >
                {product.category}
              </Link>
              <h1 className="text-2xl lg:text-3xl font-black tracking-tighter leading-none">{product.name}</h1>
              {product.stock === 0 && (
                <div className="inline-block bg-red-500 text-white px-4 py-1.5 rounded-full mt-2 animate-pulse">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em]">Arrive Soon / Out of Stock</p>
                </div>
              )}
              <div className="inline-block bg-gold text-black px-8 py-3 rounded-2xl mt-4 shadow-[0_20px_50px_rgba(212,175,55,0.3)] border-2 border-white/30 transform hover:scale-105 transition-transform">
                <p className="text-4xl lg:text-5xl font-black tracking-tighter">৳{product.price.toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-5">
              {/* Marketing Text */}
              <div className="bg-slate-50 text-black p-5 rounded-2xl border border-slate-100 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-gold">Why this is the best</p>
                <p className="text-[11px] font-bold leading-relaxed text-black/80">
                  {product.whybest || product.whyBest || product.marketingText || `Crafted with premium ${product.fabric.toLowerCase()}, this piece offers a perfect blend of luxury and durability.`}
                </p>
              </div>

              {/* Size Selection */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="text-[8px] font-black uppercase tracking-widest text-slate-300">Size</h4>
                  <button onClick={() => setShowSizeChart(true)} className="text-[8px] font-bold text-slate-200 hover:text-black transition-colors">USA Chart</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {SIZES.map(size => (
                    <button
                      key={size}
                      onClick={() => {
                        setTempSize(size);
                        setError("");
                      }}
                      className={`w-7 h-7 rounded-md border font-black text-[8px] transition-all flex items-center justify-center ${tempSize === size ? 'border-black bg-black text-gold' : 'border-slate-50 hover:border-slate-200 text-slate-300'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Selection */}
              <div className="space-y-2">
                <h4 className="text-[8px] font-black uppercase tracking-widest text-slate-300">Color</h4>
                <div className="flex gap-2">
                  {(product.colors || []).map(color => (
                    <button
                      key={color}
                      onClick={() => setTempColor(color)}
                      className={`w-6 h-6 rounded-full border p-0.5 transition-all ${tempColor === color ? 'border-black scale-110' : 'border-transparent'}`}
                    >
                      <div className="w-full h-full rounded-full border border-black/5" style={{ backgroundColor: color }} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Technical Info - Ultra Compact */}
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50/50 rounded-xl border border-slate-50">
                <div>
                  <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-0.5">Fabric</p>
                  <p className="text-[9px] font-bold text-slate-600">{product.fabric}</p>
                </div>
                <div>
                  <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-0.5">Weight</p>
                  <p className="text-[9px] font-bold text-slate-600">{product.gsm} GSM</p>
                </div>
              </div>

              {error && <p className="text-red-500 text-[8px] font-black text-center uppercase tracking-widest">{error}</p>}

              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center bg-gold/5 p-4 rounded-2xl border border-gold/20">
                  <p className="text-[10px] font-black text-black uppercase tracking-widest">Total Price</p>
                  <p className="text-3xl font-black text-black drop-shadow-sm">৳{product.price.toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    disabled={product.stock === 0}
                    onClick={handleAdd}
                    className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${product.stock === 0 ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : isAdded ? 'bg-emerald-500 text-black' : 'bg-white border-2 border-black text-black hover:bg-black hover:text-white'}`}
                  >
                    {product.stock === 0 ? 'Out of Stock' : isAdded ? 'Added' : 'Add to Bag'}
                    <ShoppingBag className="w-4 h-4 text-black" />
                  </button>
                  <button 
                    disabled={product.stock === 0}
                    onClick={handlePurchase}
                    className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 shadow-xl ${product.stock === 0 ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-gold text-black shadow-gold/20 hover:scale-[1.02]'}`}
                  >
                    {product.stock === 0 ? 'Arrive Soon' : 'Purchase'}
                    <ChevronRight className="w-4 h-4 text-black" />
                  </button>
                </div>
              </div>

              <div className="flex justify-center gap-6 pt-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-2.5 h-2.5 text-slate-200" />
                  <span className="text-[7px] font-bold text-slate-300 uppercase tracking-widest">Secure Payment</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* You May Like More - High Density Grid */}
      <div className="max-w-7xl mx-auto px-4 py-24">
        <div className="flex items-center gap-6 mb-12">
          <div className="h-[1px] flex-1 bg-gold/20" />
          <h3 className="text-sm font-black uppercase tracking-[0.4em] text-black">You May Like More</h3>
          <div className="h-[1px] flex-1 bg-gold/20" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-12">
          {relatedProducts.map(p => (
            <ProductCard key={p.id} product={p} onQuickAdd={() => {}} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
