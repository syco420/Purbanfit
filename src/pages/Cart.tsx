import React from "react";
import { motion } from "framer-motion";
import { Trash2, Plus, Minus, ShoppingBag, ChevronRight, ArrowLeft, Heart, Edit2, X, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { CartItem, Product } from "../types";
import ProductCard from "../components/ProductCard";

interface CartProps {
  cart: CartItem[];
  removeFromCart: (id: number, size: string, color: string) => void;
  updateQuantity: (id: number, size: string, color: string, delta: number) => void;
  updateCartItem: (oldItem: CartItem, newSize: string, newColor: string) => void;
  onQuickAdd: (product: Product) => void;
  onCheckout: () => void;
  products: Product[];
  isLoading: boolean;
}

const Cart: React.FC<CartProps> = ({ cart, removeFromCart, updateQuantity, updateCartItem, onQuickAdd, onCheckout, products, isLoading }) => {
  const [editingItem, setEditingItem] = React.useState<{idx: number, size: string, color: string} | null>(null);
  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  
  // Recommendations: products not in cart
  const recommendations = products.filter(p => !cart.some(item => item.id === p.id)).slice(0, 8);

  return (
    <div className="pt-12 pb-20 min-h-screen bg-[#fafafa]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tight uppercase">My Bag</h1>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">
              {cartCount} {cartCount === 1 ? 'Item' : 'Items'} Selected
            </p>
          </div>
          <Link to="/" className="flex items-center gap-2 text-slate-400 hover:text-black transition-colors">
            <ArrowLeft className="w-3 h-3" />
            <span className="text-[9px] font-black uppercase tracking-widest">Back</span>
          </Link>
        </div>

        {cart.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[2.5rem] p-16 text-center shadow-sm border border-slate-100"
          >
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingBag className="w-6 h-6 text-slate-200" />
            </div>
            <h2 className="text-xl font-bold mb-2">Your bag is empty</h2>
            <p className="text-slate-400 text-xs mb-8 max-w-[200px] mx-auto leading-relaxed">Time to fill it with some SoulThread magic.</p>
            <Link 
              to="/"
              className="inline-flex bg-gold text-black px-8 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-lg shadow-gold/10"
            >
              Shop Now
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-7 space-y-4">
              {cart.map((item, idx) => (
                <motion.div 
                  layout
                  key={`${item.id}-${item.selectedSize}-${item.selectedColor}-${idx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-[2rem] p-4 flex gap-6 shadow-sm border border-slate-100 group relative"
                >
                  <div className="w-24 h-32 bg-slate-50 rounded-xl overflow-hidden flex-shrink-0">
                    <img src={item.image || undefined} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  
                  <div className="flex-1 flex flex-col justify-between py-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-sm font-bold tracking-tight mb-0.5">{item.name}</h3>
                        <div className="flex gap-2 items-center">
                          {editingItem?.idx === idx ? (
                            <div className="flex flex-col gap-2 mt-2">
                              <div className="flex gap-1">
                                {['S', 'M', 'L', 'XL', 'XXL'].map(s => (
                                  <button 
                                    key={s}
                                    onClick={() => setEditingItem({...editingItem, size: s})}
                                    className={`w-6 h-6 rounded-md text-[8px] font-black border transition-all ${editingItem.size === s ? 'bg-black text-white border-black' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'}`}
                                  >
                                    {s}
                                  </button>
                                ))}
                              </div>
                              <div className="flex gap-1">
                                {(item.colors || ["Black", "White", "Navy"]).map(c => (
                                  <button 
                                    key={c}
                                    onClick={() => setEditingItem({...editingItem, color: c})}
                                    className={`w-6 h-6 rounded-full border-2 transition-all ${editingItem.color === c ? 'border-gold scale-110' : 'border-transparent opacity-60 hover:opacity-100'}`}
                                    style={{ backgroundColor: c }}
                                  />
                                ))}
                              </div>
                              <div className="flex gap-2 mt-1">
                                <button 
                                  onClick={() => {
                                    updateCartItem(item, editingItem.size, editingItem.color);
                                    setEditingItem(null);
                                  }}
                                  className="bg-black text-white px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-1"
                                >
                                  <Check className="w-2 h-2" /> Save
                                </button>
                                <button 
                                  onClick={() => setEditingItem(null)}
                                  className="bg-slate-100 text-slate-400 px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest flex items-center gap-1"
                                >
                                  <X className="w-2 h-2" /> Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{item.selectedSize}</span>
                              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.selectedColor }} />
                              <span className="text-[9px] font-bold text-slate-400">{item.fabric.split(' ')[0]}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button 
                          onClick={() => setEditingItem({idx, size: item.selectedSize, color: item.selectedColor})}
                          className="p-1.5 text-slate-200 hover:text-indigo-400 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => removeFromCart(item.id, item.selectedSize, item.selectedColor)} 
                          className="p-1.5 text-slate-200 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between items-end">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-3 bg-slate-50 rounded-lg px-2.5 py-1 w-fit">
                          <button 
                            onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, -1)} 
                            className="p-0.5 hover:text-black text-slate-300 transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-black w-4 text-center">{item.quantity}</span>
                          <button 
                            onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, 1)} 
                            className="p-0.5 hover:text-black text-slate-300 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button 
                          onClick={onCheckout}
                          className="text-[8px] font-black uppercase tracking-widest text-indigo-600 hover:underline text-left"
                        >
                          Buy this item only
                        </button>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Subtotal</p>
                        <span className="text-lg font-black text-black">৳{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 sticky top-32">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] mb-6 text-slate-400">Checkout Details</h2>
                
                <div className="space-y-3 mb-8">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400 font-bold uppercase tracking-widest">Subtotal</span>
                    <span className="font-black text-slate-900">৳{cartTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-400 font-bold uppercase tracking-widest">Shipping</span>
                      <span className="text-slate-900 font-black uppercase tracking-widest text-[8px]">Calculated at Checkout</span>
                    </div>
                    <div className="flex flex-col gap-1 mt-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Shipping Rates:</p>
                      <div className="flex justify-between text-[8px] font-bold">
                        <span>Inside Dhaka</span>
                        <span>৳80</span>
                      </div>
                      <div className="flex justify-between text-[8px] font-bold">
                        <span>Outside Dhaka</span>
                        <span>৳140</span>
                      </div>
                      <div className="flex justify-between text-[8px] font-black text-red-500">
                        <span>Cumilla Special</span>
                        <span>৳50</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-[1px] bg-slate-50 my-4" />
                  <div className="flex justify-between items-center">
                    <span className="font-black uppercase tracking-widest text-[10px]">Total</span>
                    <span className="text-2xl font-black">৳{cartTotal.toLocaleString()}</span>
                  </div>
                  <p className="text-[7px] text-slate-300 font-bold uppercase tracking-widest text-center">+ Shipping Cost</p>
                </div>

                <button 
                  onClick={onCheckout}
                  className="w-full bg-gold text-black py-5 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:scale-[1.02] transition-all active:scale-95 shadow-lg shadow-gold/20"
                >
                  Secure Checkout
                  <ChevronRight className="w-4 h-4" />
                </button>
                
                <p className="text-[8px] text-slate-300 text-center font-bold uppercase tracking-widest mt-6">
                  SoulThread Secure Payment
                </p>
              </div>
            </div>
          </div>
        )}

        {/* You May Like More */}
        <section className="mt-32">
          <div className="flex items-center gap-6 mb-12">
            <div className="h-[1px] flex-1 bg-gold/20" />
            <h3 className="text-sm font-black uppercase tracking-[0.4em] text-black">You May Like More</h3>
            <div className="h-[1px] flex-1 bg-gold/20" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-12">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-4 animate-pulse">
                  <div className="aspect-[3/4] bg-slate-100 rounded-2xl" />
                  <div className="h-3 bg-slate-100 rounded w-3/4" />
                </div>
              ))
            ) : (
              recommendations.map(p => (
                <ProductCard key={p.id} product={p} onQuickAdd={onQuickAdd} />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Cart;
