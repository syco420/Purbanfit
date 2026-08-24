import React from "react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { Product } from "../types";

interface ProductCardProps {
  product: Product;
  onQuickAdd: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickAdd }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group"
    >
      <Link to={`/product/${product.id}`}>
        <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden bg-slate-100 mb-8 shadow-sm group-hover:shadow-2xl group-hover:shadow-slate-200 transition-all duration-500">
          <img 
            src={product.image || undefined} 
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          {product.stock === 0 ? (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
              <div className="bg-white/90 px-6 py-2 rounded-full shadow-xl">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500">Arrive Soon</p>
              </div>
            </div>
          ) : (
            <div className="absolute bottom-6 left-6 right-6 flex justify-between items-center translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-75">
              <button className="bg-gold text-black px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl">
                View Details
              </button>
              <div className="flex gap-1.5">
                {(product.colors || []).map(c => (
                  <div key={c} className="w-3 h-3 rounded-full border border-white/50 shadow-sm" style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          )}
          
          <button 
            disabled={product.stock === 0}
            onClick={(e) => {
              e.preventDefault();
              if (product.stock !== 0) onQuickAdd(product);
            }}
            className={`absolute top-6 right-6 p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity ${product.stock === 0 ? 'cursor-not-allowed opacity-50' : 'hover:bg-black hover:text-gold'}`}
          >
            <Heart className="w-4 h-4" />
          </button>
        </div>
      </Link>
      
      <div className="flex justify-between items-start px-2">
        <div>
          <h4 className="font-bold text-lg mb-1 group-hover:text-indigo-600 transition-colors">{product.name}</h4>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{product.fabric}</p>
        </div>
        <div className="text-right">
          <div className="inline-block bg-gold text-black px-3 py-1 rounded-lg shadow-md shadow-gold/10">
            <span className="font-black text-sm tracking-tight">৳{product.price.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
