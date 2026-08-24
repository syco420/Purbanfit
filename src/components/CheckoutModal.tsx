import React, { useState } from "react";
import { motion } from "framer-motion";
import { X, ChevronRight, MapPin, Phone, User, Mail, Truck, Lock, CheckCircle2 } from "lucide-react";
import { CartItem, Product, User as UserType } from "../types";
import { SECURITY_QUESTIONS } from "../data/products";

interface CheckoutModalProps {
  onClose: () => void;
  onComplete: (customerInfo: any) => void;
  cart: CartItem[];
  singleItem: { product?: Product; size?: string; color?: string } | null;
  user: UserType | null;
  isLoggedIn: boolean;
  settings: Record<string, string>;
}

const CheckoutModal: React.FC<CheckoutModalProps> = ({ onClose, onComplete, cart, singleItem, user, isLoggedIn, settings }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    address: user?.address || "",
    billingAddress: user?.address || "",
    sameAsShipping: true,
    city: "Dhaka",
    paymentMethod: "bKash",
    createAccount: false,
    password: "",
    securityQuestion: user?.securityQuestion || SECURITY_QUESTIONS[0],
    securityAnswer: user?.securityAnswer || "",
  });

  const [hasConfirmedPhoneMatch, setHasConfirmedPhoneMatch] = useState(false);

  const subtotal = singleItem?.product 
    ? singleItem.product.price 
    : cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const getShippingCost = (location: string) => {
    if (location === "Inside Dhaka") return 80;
    if (location === "Cumilla") return 50;
    return 140;
  };

  const shippingCost = getShippingCost(formData.city);
  const total = subtotal + shippingCost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!formData.name || !formData.phone || !formData.address) {
      alert("Please fill in all required fields");
      return;
    }

    if (!isLoggedIn && !formData.createAccount) {
      alert("Account creation is mandatory for premium orders. Please check 'One-click Account Create'.");
      return;
    }

    if (!isLoggedIn && formData.createAccount) {
      if (!formData.email || !formData.password) {
        alert("Email and Password are required to create an account");
        return;
      }
      
      const allowedDomains = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com"];
      const emailDomain = formData.email.split("@")[1]?.toLowerCase();
      if (!allowedDomains.includes(emailDomain)) {
        alert("Please use a valid email address (Gmail, Yahoo, Outlook, or Hotmail).");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      // Check for duplicate orders
      const checkResponse = await fetch(`/api/orders/check-duplicate?email=${encodeURIComponent(formData.email)}&phone=${encodeURIComponent(formData.phone)}`);
      const checkData = await checkResponse.json();

      if (checkData.status === "duplicate") {
        alert("Sir, an order has already been placed with this email and phone number. Please kindly use a different email or number to proceed.");
        setIsSubmitting(false);
        return;
      }

      // Check for existing account if creating one
      if (!isLoggedIn && formData.createAccount) {
        const userCheckRes = await fetch(`/api/users/check-duplicate?email=${encodeURIComponent(formData.email)}&phone=${encodeURIComponent(formData.phone)}`);
        const userCheckData = await userCheckRes.json();
        if (userCheckData.exists) {
          alert("Sir, an account with this email or phone number already exists. Please use a different email or number to create a new account.");
          setIsSubmitting(false);
          return;
        }
      }

      if (checkData.status === "phone_match" && !hasConfirmedPhoneMatch) {
        const confirm = window.confirm("Sir, this phone number is already associated with an existing order under a different email. Are you sure you want to proceed with this order?");
        if (!confirm) {
          setIsSubmitting(false);
          return;
        }
        setHasConfirmedPhoneMatch(true);
      }

      await onComplete({
        ...formData,
        billingAddress: formData.sameAsShipping ? formData.address : formData.billingAddress,
        total
      });
    } catch (error) {
      console.error("Checkout error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentMethods = [
    { id: "bKash", label: "bKash", color: "bg-[#D12053]" },
    { id: "Nagad", label: "Nagad", color: "bg-[#F7941D]" },
    { id: "Upay", label: "Upay", color: "bg-[#FFD400]" },
    { id: "Visa", label: "Visa", color: "bg-[#1A1F71]", disabled: true },
    { id: "Mastercard", label: "Mastercard", color: "bg-[#EB001B]", disabled: true },
    { id: "COD", label: "Cash on Delivery", color: "bg-slate-800" },
  ];

  const isMobilePayment = ["bKash", "Nagad", "Upay"].includes(formData.paymentMethod);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center px-4 py-10 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-md"
      />
      
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.95 }}
        className="relative bg-white w-full max-w-5xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col lg:flex-row my-auto"
      >
        {/* Left: Order Summary */}
        <div className="lg:w-[35%] bg-slate-50 p-6 lg:p-10 border-b lg:border-b-0 lg:border-r border-slate-100">
          <h3 className="text-xs font-black uppercase tracking-[0.3em] text-black mb-6">Order Summary</h3>
          
          <div className="space-y-4 mb-6 max-h-[250px] overflow-y-auto pr-2 no-scrollbar">
            {singleItem?.product ? (
              <div className="flex gap-4 items-center bg-white p-3 rounded-2xl border border-slate-100">
                <div className="w-14 h-20 bg-slate-50 rounded-xl overflow-hidden flex-shrink-0 border border-slate-100">
                  <img src={singleItem.product.image || undefined} alt="" className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-xs font-black leading-tight text-black">{singleItem.product.name}</p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                    {singleItem.size} / {singleItem.color}
                  </p>
                </div>
                <div className="ml-auto text-xs font-black text-black">৳{singleItem.product.price.toLocaleString()}</div>
              </div>
            ) : (
              (cart || []).map((item, idx) => (
                <div key={idx} className="flex gap-4 items-center bg-white p-3 rounded-2xl border border-slate-100">
                  <div className="w-14 h-20 bg-slate-50 rounded-xl overflow-hidden flex-shrink-0 border border-slate-100">
                    <img src={item.image || undefined} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-black leading-tight text-black">{item.name}</p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                      Qty: {item.quantity} / {item.selectedSize}
                    </p>
                  </div>
                  <div className="text-xs font-black text-black">৳{(item.price * item.quantity).toLocaleString()}</div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 pt-6 border-t border-slate-200">
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <span>Subtotal</span>
              <span className="text-black">৳{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <span>Shipping</span>
              <span className="text-black">৳{shippingCost.toLocaleString()}</span>
            </div>
            {formData.city === "Cumilla" && (
              <div className="py-3 px-4 bg-red-50 rounded-xl border-2 border-red-200 shadow-inner">
                <p className="text-[11px] font-black text-red-600 uppercase tracking-widest text-center 
                  drop-shadow-[1px_1px_0px_rgba(255,255,255,1)] 
                  [text-shadow:1px_1px_0px_rgba(0,0,0,0.1),2px_2px_0px_rgba(0,0,0,0.05)]">
                  Cumilla Special: ৳50 Delivery Guaranty
                </p>
              </div>
            )}
            <div className="flex justify-between items-center pt-4">
              <span className="text-xs font-black uppercase tracking-widest text-black">Total</span>
              <span className="text-3xl font-black text-gold drop-shadow-sm">৳{total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right: Form */}
        <div className="lg:w-[65%] p-6 lg:p-10 relative bg-white overflow-y-auto no-scrollbar max-h-[80vh] lg:max-h-none">
          <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-slate-50 rounded-full transition-colors">
            <X className="w-5 h-5 text-black" />
          </button>
          
          <h3 className="text-xs font-black uppercase tracking-[0.3em] text-black mb-6">Shipping & Payment</h3>

          {isLoggedIn && user && (
            <div className="mb-6 bg-emerald-50 p-4 rounded-2xl border border-emerald-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-emerald-200 shadow-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">Logged in as</p>
                <p className="text-xs font-black text-black">{user.email}</p>
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  required
                  type="text" 
                  placeholder="Full Name" 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>
              
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  required
                  type="tel" 
                  placeholder="Phone Number" 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <MapPin className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
                <textarea 
                  required
                  placeholder="Full Shipping Address" 
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors resize-none"
                  value={formData.address}
                  onChange={e => setFormData({...formData, address: e.target.value})}
                />
              </div>

              <div className="flex items-center gap-2 px-1">
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, sameAsShipping: !formData.sameAsShipping})}
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${formData.sameAsShipping ? 'bg-black border-black' : 'border-slate-300'}`}
                >
                  {formData.sameAsShipping && <CheckCircle2 className="w-3 h-3 text-white" />}
                </button>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Billing address same as shipping</span>
              </div>

              {!formData.sameAsShipping && (
                <div className="relative animate-in fade-in slide-in-from-top-2 duration-300">
                  <MapPin className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
                  <textarea 
                    required
                    placeholder="Billing Address" 
                    rows={2}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors resize-none"
                    value={formData.billingAddress}
                    onChange={e => setFormData({...formData, billingAddress: e.target.value})}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Select Location</p>
                <div className="grid grid-cols-3 gap-2">
                  {["Inside Dhaka", "Outside Dhaka", "Cumilla"].map(loc => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setFormData({...formData, city: loc})}
                      className={`py-3 rounded-lg text-[8px] font-black uppercase tracking-widest border transition-all ${formData.city === loc ? 'bg-black text-white border-black' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Payment Method</p>
                <div className="grid grid-cols-3 gap-2">
                  {paymentMethods.map(method => (
                    <button
                      key={method.id}
                      type="button"
                      disabled={method.disabled}
                      onClick={() => setFormData({...formData, paymentMethod: method.id})}
                      className={`relative py-2.5 rounded-lg text-[8px] font-black uppercase tracking-widest border transition-all flex flex-col items-center justify-center gap-1 ${formData.paymentMethod === method.id ? 'border-gold bg-gold/5 ring-1 ring-gold' : 'border-slate-100 bg-white text-slate-500 hover:border-slate-300'} ${method.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className={`w-2 h-2 rounded-full ${method.color}`} />
                      {method.label}
                      {method.disabled && <span className="absolute -top-1 -right-1 bg-slate-100 text-[6px] px-1 rounded">Soon</span>}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {formData.paymentMethod === "COD" && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="text-[10px] font-bold text-slate-600 text-center italic">
                  "We will call you for confirmation."
                </p>
              </div>
            )}

            {isMobilePayment && (
              <div className="bg-red-50 p-6 rounded-2xl border-2 border-red-100 space-y-3 animate-in fade-in slide-in-from-top-2">
                <p className="text-[10px] font-black text-red-600 uppercase tracking-widest text-center animate-pulse">
                  Advance Payment Required
                </p>
                <div className="space-y-2">
                  <p className="text-[9px] font-bold text-slate-600 text-center leading-relaxed">
                    Please pay <span className="text-black font-black">15% advance (৳{(total * 0.15).toFixed(0)})</span> to our {formData.paymentMethod} number:
                  </p>
                  <p className="text-xl font-black text-black text-center tracking-widest animate-pulse">
                    {formData.paymentMethod === 'bKash' ? settings.bkash_number :
                     formData.paymentMethod === 'Nagad' ? settings.nagad_number :
                     settings.upay_number || '01XXXXXXXXX'}
                  </p>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest text-center">
                    Use "Send Money" option. You can provide TrxID after order.
                  </p>
                </div>
              </div>
            )}

            {!isLoggedIn && (
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
                <div className="flex items-center gap-3">
                  <button 
                    type="button"
                    onClick={() => setFormData({...formData, createAccount: !formData.createAccount})}
                    className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${formData.createAccount ? 'bg-gold border-gold' : 'bg-white border-slate-300'}`}
                  >
                    {formData.createAccount && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                  </button>
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-black uppercase tracking-widest">One-click Account Create</span>
                    <span className="text-[7px] font-bold text-red-500 uppercase tracking-widest mt-0.5">Mandatory: You must create an account to place an order</span>
                  </div>
                </div>

                {formData.createAccount && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          required
                          type="email" 
                          placeholder="Email Address" 
                          className="w-full bg-white border border-slate-200 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors"
                          value={formData.email}
                          onChange={e => setFormData({...formData, email: e.target.value})}
                        />
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          required
                          type="password" 
                          placeholder="Create Password" 
                          className="w-full bg-white border border-slate-200 rounded-xl py-4 pl-12 pr-4 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors"
                          value={formData.password}
                          onChange={e => setFormData({...formData, password: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Security Question (Optional)</label>
                        <select 
                          className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold transition-colors"
                          value={formData.securityQuestion}
                          onChange={e => setFormData({...formData, securityQuestion: e.target.value})}
                        >
                          <option value="">Select Question</option>
                          {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Your Answer (Optional)</label>
                        <input 
                          type="text" 
                          placeholder="Your Answer" 
                          className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold text-black focus:outline-none focus:border-gold transition-colors"
                          value={formData.securityAnswer}
                          onChange={e => setFormData({...formData, securityAnswer: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button 
              type="submit"
              disabled={isSubmitting}
              className={`w-full bg-gold text-black py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all shadow-xl shadow-gold/20 mt-4 ${isSubmitting ? 'opacity-70 cursor-not-allowed scale-95' : 'hover:scale-[1.02]'}`}
            >
              {isSubmitting ? (
                <>
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
                  />
                  Processing...
                </>
              ) : (
                <>
                  Confirm Order
                  <ChevronRight className="w-5 h-5" />
                </>
              )}
            </button>
            
            <div className="flex items-center justify-center gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest pt-2">
              <Truck className="w-3 h-3 text-black" />
              Delivery Guaranty
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default CheckoutModal;
