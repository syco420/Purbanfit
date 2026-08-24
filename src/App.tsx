import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Home as HomeIcon, ShoppingBag, Menu, CheckCircle2, ChevronRight, User as UserIcon } from "lucide-react";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import CheckoutModal from "./components/CheckoutModal";
import MagicNotification from "./components/MagicNotification";
import Account from "./pages/Account";
import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Admin from "./pages/Admin";
import { Product, CartItem, User, Order } from "./types";
import { CATEGORIES } from "./data/products";

export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("soulthread_user");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem("soulthread_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("soulthread_user");
    }
  }, [user]);

  // Fetch latest user data on mount if logged in
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "soulthread_user") {
        if (e.newValue) {
          setUser(JSON.parse(e.newValue));
        } else {
          setUser(null);
        }
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      if (user?.email) {
        try {
          const res = await fetch(`/api/users/by-email/${user.email}?t=${Date.now()}`, { cache: 'no-store' });
          const data = await res.json();
          if (data.success) {
            // Only update if it's the same user to prevent mixing
            if (user && user.email === data.user.email) {
              setUser(data.user);
            }
          } else {
            // If user not found on server or error, clear local session to prevent mixing
            setUser(null);
            localStorage.removeItem("soulthread_user");
          }
        } catch (err) {
          console.error("Failed to fetch user data", err);
        }
      }
    };
    fetchUser();
  }, [user?.email]); // Re-run when user email changes
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCheckoutSuccess, setShowCheckoutSuccess] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutData, setCheckoutData] = useState<{ product?: Product, size?: string, color?: string } | null>(null);
  const [notification, setNotification] = useState<{ show: boolean, message: string, type: "success" | "error" }>({
    show: false,
    message: "",
    type: "success"
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const timestamp = Date.now();
        // Trigger health check for auto-setup
        fetch(`/api/health?t=${timestamp}`).catch(() => {});
        
        const [prodRes, setRes] = await Promise.all([
          fetch(`/api/products?t=${timestamp}`, { cache: 'no-store' }),
          fetch(`/api/settings?t=${timestamp}`, { cache: 'no-store' })
        ]);
        
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data)) {
            setProducts(data);
          }
        }
        if (setRes.ok) setSettings(await setRes.json());
      } catch (error) {
        console.error("Failed to fetch data from Supabase", error);
        setProducts([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();

    // WebSocket for real-time settings and product sync across all tabs
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket;
    let reconnectTimeout: any;

    const connect = () => {
      try {
        ws = new WebSocket(`${protocol}//${window.location.host}`);
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'SETTINGS_UPDATED' && data.settings) {
              setSettings(data.settings);
            }
            if (data.type === 'PRODUCTS_UPDATED' && Array.isArray(data.products)) {
              setProducts(data.products);
            }
          } catch (e) {
            console.error("WS error:", e);
          }
        };
        ws.onclose = () => {
          reconnectTimeout = setTimeout(connect, 3000);
        };
      } catch (e) {
        console.error("WS connection error:", e);
      }
    };
    connect();

    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  useEffect(() => {
    if (settings.site_name) {
      document.title = `${settings.site_name} | ${settings.site_tagline || 'Wear Your Soul'}`;
    }
  }, [settings.site_name, settings.site_tagline]);

  const handleAddToCart = (product: Product, size: string, color: string, showNotification = true) => {
    setCart(prev => {
      const existing = prev.find(item => 
        item.id === product.id && 
        item.selectedSize === size && 
        item.selectedColor === color
      );
      
      if (existing) {
        return prev.map(item => 
          (item.id === product.id && item.selectedSize === size && item.selectedColor === color)
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { ...product, selectedSize: size, selectedColor: color, quantity: 1 }];
    });

    if (showNotification) {
      setNotification({
        show: true,
        message: "Product added to cart! Please select your size and color before checkout.",
        type: "success"
      });
    }
  };

  const removeFromCart = (id: number, size: string, color: string) => {
    setCart(prev => prev.filter(item => 
      !(item.id === id && item.selectedSize === size && item.selectedColor === color)
    ));
  };

  const updateQuantity = (id: number, size: string, color: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id && item.selectedSize === size && item.selectedColor === color) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const updateCartItem = (oldItem: CartItem, newSize: string, newColor: string) => {
    setCart(prev => {
      // Check if an item with the new size/color already exists
      const existing = prev.find(item => 
        item.id === oldItem.id && 
        item.selectedSize === newSize && 
        item.selectedColor === newColor
      );

      if (existing && (newSize !== oldItem.selectedSize || newColor !== oldItem.selectedColor)) {
        // Merge with existing item
        return prev.filter(item => 
          !(item.id === oldItem.id && item.selectedSize === oldItem.selectedSize && item.selectedColor === oldItem.selectedColor)
        ).map(item => 
          (item.id === oldItem.id && item.selectedSize === newSize && item.selectedColor === newColor)
            ? { ...item, quantity: item.quantity + oldItem.quantity }
            : item
        );
      }

      // Just update the current item
      return prev.map(item => 
        (item.id === oldItem.id && item.selectedSize === oldItem.selectedSize && item.selectedColor === oldItem.selectedColor)
          ? { ...item, selectedSize: newSize, selectedColor: newColor }
          : item
      );
    });
  };

  const handleCheckout = () => {
    setShowCheckoutModal(true);
    setCheckoutData(null); // Full cart checkout
  };

  const handleSinglePurchase = (product: Product, size: string, color: string) => {
    setCheckoutData({ product, size, color });
    setShowCheckoutModal(true);
  };

  const completeCheckout = async (customerInfo: any) => {
    const orderId = `ST-${Math.floor(Math.random() * 1000000)}`;
    const items = checkoutData?.product 
      ? [{ ...checkoutData.product, selectedSize: checkoutData.size!, selectedColor: checkoutData.color!, quantity: 1 }]
      : [...cart];

    const newOrder: Order = {
      id: orderId,
      date: new Date().toLocaleDateString(),
      items,
      total: customerInfo.total,
      status: "Pending",
      paymentMethod: customerInfo.paymentMethod,
      payment_method: customerInfo.paymentMethod,
      address: customerInfo.address,
      billingAddress: customerInfo.billingAddress,
      billing_address: customerInfo.billingAddress,
    };

    // Send to backend
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          customer_name: customerInfo.name,
          customer_email: customerInfo.email,
          customer_phone: customerInfo.phone,
          address: customerInfo.address,
          billingAddress: customerInfo.billingAddress,
          billing_address: customerInfo.billingAddress, // Map to snake_case too
          location: customerInfo.city,
          total: customerInfo.total,
          paymentMethod: customerInfo.paymentMethod,
          payment_method: customerInfo.paymentMethod, // Map to snake_case too
          items
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Failed to save order to database");
      }

      let registrationSuccessful = false;
      if (customerInfo.createAccount) {
        const regResponse = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: customerInfo.name,
            email: customerInfo.email,
            phone: customerInfo.phone,
            address: customerInfo.address,
            password: customerInfo.password,
            securityQuestion: customerInfo.securityQuestion,
            securityAnswer: customerInfo.securityAnswer,
            role: 'Customer'
          })
        });
        if (regResponse.ok) {
          registrationSuccessful = true;
        } else {
          console.error("Account registration failed, but order was saved.");
        }
      }

      // Only update user state if it's a new account OR if the email matches the current user
      // This prevents logging out an admin/user when they place an order for someone else
      if (registrationSuccessful || (user && user.email === customerInfo.email)) {
        // Fetch full updated user data from backend to ensure all history is included
        try {
          const res = await fetch(`/api/users/by-email/${customerInfo.email}?t=${Date.now()}`, { cache: 'no-store' });
          const data = await res.json();
          if (data.success) {
            setUser(data.user);
          } else if (registrationSuccessful) {
            // Fallback if fetch fails but we just registered
            const newUser = {
              name: customerInfo.name,
              email: customerInfo.email,
              phone: customerInfo.phone,
              address: customerInfo.address,
              orders: [newOrder]
            };
            setUser(newUser);
          }
        } catch (err) {
          console.error("Failed to fetch updated user data", err);
          // Fallback to local update
          if (user) {
            setUser({
              ...user,
              orders: [newOrder, ...(user.orders || [])]
            });
          }
        }
      }

      setShowCheckoutModal(false);
      setShowCheckoutSuccess(true);
      if (!checkoutData) {
        setCart([]);
      }
    } catch (error: any) {
      console.error("Failed to sync order or register to backend", error);
      alert(`Order failed: ${error.message}. Please try again.`);
    }
  };

  const handleUpdateProfile = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const handleDeleteOrder = (orderId: string) => {
    if (user) {
      setUser({
        ...user,
        orders: user.orders.filter(o => o.id !== orderId)
      });
    }
  };

  const handleUpdateTrxId = (orderId: string, trxId: string) => {
    if (user) {
      setUser({
        ...user,
        orders: user.orders.map(o => o.id === orderId ? { ...o, trxId, trx_id: trxId } : o)
      });
    }
  };

  const handleLogout = () => {
    setUser(null);
    setCart([]);
    localStorage.removeItem("soulthread_user");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Router>
      <div className="min-h-screen bg-[#fafafa] text-slate-900 font-sans selection:bg-black selection:text-white">
        <AnimatePresence>
          {isLoading && (
            <motion.div 
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[500] bg-white flex flex-col items-center justify-center"
            >
              <div className="relative">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-24 h-24 rounded-full border-2 border-slate-100 border-t-gold"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center border-2 border-gold shadow-lg overflow-hidden">
                    <img 
                      src={settings.site_logo || settings.logo || "https://storage.googleapis.com/file-extract.appspot.com/ais-dev-cvtpserm26cqodubtwonf6-73278674999.asia-southeast1.run.app/input_file_0.png"} 
                      alt="Logo" 
                      className="w-8 h-8 object-contain p-1"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=100&q=80";
                      }}
                    />
                  </div>
                </div>
              </div>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-8 text-center"
              >
                <h2 className="text-xl font-black uppercase tracking-[0.3em] italic">{settings.site_name || "SoulThread"}</h2>
                <p className="text-[8px] font-black text-gold uppercase tracking-[0.5em] mt-2 animate-pulse">{settings.site_tagline || "Loading Excellence..."}</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {!window.location.pathname.startsWith('/admin') && (
          <Navbar 
            cartCount={cartCount} 
            onOpenMenu={() => setIsMobileMenuOpen(true)} 
            isLoggedIn={!!user}
            settings={settings}
          />
        )}

        <div className={!window.location.pathname.startsWith('/admin') ? "pt-20" : ""}>
          <Routes>
            <Route path="/" element={<Home selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} onQuickAdd={(p) => handleAddToCart(p, "M", p.colors?.[0] || "Default")} products={products} isLoading={isLoading} settings={settings} />} />
            <Route path="/product/:id" element={<ProductDetail onAddToCart={(p, s, c) => handleAddToCart(p, s, c, true)} onPurchase={handleSinglePurchase} onCategorySelect={setSelectedCategory} products={products} isLoading={isLoading} />} />
            <Route path="/cart" element={<Cart cart={cart} removeFromCart={removeFromCart} updateQuantity={updateQuantity} updateCartItem={updateCartItem} onQuickAdd={(p) => handleAddToCart(p, "M", p.colors?.[0] || "Default")} onCheckout={handleCheckout} products={products} isLoading={isLoading} />} />
            <Route path="/account" element={<Account key={user?.email || 'guest'} user={user} onLogout={handleLogout} onUpdateProfile={handleUpdateProfile} onDeleteOrder={handleDeleteOrder} onUpdateTrxId={handleUpdateTrxId} onLogin={setUser} settings={settings} />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </div>

        <MagicNotification 
          show={notification.show}
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(prev => ({ ...prev, show: false }))}
        />

        <Footer settings={settings} />

        {/* --- Checkout Modal --- */}
        <AnimatePresence>
          {showCheckoutModal && (
            <CheckoutModal 
              onClose={() => setShowCheckoutModal(false)} 
              onComplete={completeCheckout}
              cart={checkoutData ? [] : cart}
              singleItem={checkoutData}
              user={user}
              isLoggedIn={!!user}
              settings={settings}
            />
          )}
        </AnimatePresence>

        {/* --- Checkout Success Modal --- */}
        <AnimatePresence>
          {showCheckoutSuccess && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] bg-black/60 backdrop-blur-xl flex items-center justify-center p-4"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="max-w-sm w-full bg-white rounded-[2.5rem] p-8 text-center relative shadow-[0_50px_100px_rgba(0,0,0,0.3)] overflow-hidden"
              >
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gold via-black to-gold" />
                
                <div className="flex justify-end mb-4">
                  <Link 
                    to="/account"
                    onClick={() => setShowCheckoutSuccess(false)}
                    className="bg-black text-white px-4 py-2 rounded-xl font-black text-[8px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg flex items-center gap-2"
                  >
                    Track Order
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>

                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", damping: 12, stiffness: 200 }}
                  className="w-16 h-16 bg-gold rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-gold/20 rotate-3"
                >
                  <CheckCircle2 className="w-8 h-8 text-black" />
                </motion.div>
                
                <div className="space-y-4">
                  <h2 className="text-2xl font-black uppercase tracking-tighter text-black leading-none italic">
                    Order Confirmed
                  </h2>
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                    <p className="text-[9px] font-black text-black uppercase tracking-widest leading-tight mb-2">
                      Your Soul is being Prepared.
                    </p>
                    <p className="text-[9px] font-medium text-slate-500 uppercase tracking-widest leading-relaxed">
                      SoulThread is more than a brand; it's a statement of existence. Our artisans are now weaving your selection with precision and passion. Thank you for being part of our legacy.
                    </p>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  <p className="text-[8px] font-black text-gold uppercase tracking-[0.4em] animate-pulse">
                    The Journey Begins Now.
                  </p>
                  
                  <button 
                    onClick={() => setShowCheckoutSuccess(false)}
                    className="w-full bg-black text-white py-4 rounded-xl font-black text-[9px] uppercase tracking-[0.3em] hover:scale-[1.02] transition-all shadow-xl"
                  >
                    Continue Shopping
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- Mobile Menu Drawer --- */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[80]"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="fixed left-0 top-0 h-full w-full max-w-[300px] bg-white z-[90] shadow-2xl flex flex-col"
              >
                <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-black flex items-center justify-center border-2 border-gold shadow-lg shadow-gold/10 flex-shrink-0">
                      <img 
                        src={settings.site_logo || settings.logo || "https://storage.googleapis.com/file-extract.appspot.com/ais-dev-cvtpserm26cqodubtwonf6-73278674999.asia-southeast1.run.app/input_file_0.png"} 
                        alt={`${settings.site_name || 'SoulThread'} Logo`} 
                        className="w-full h-full object-contain p-1"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=100&q=80";
                        }}
                      />
                    </div>
                    <div className="flex flex-col">
                      <h2 className="text-xl font-black tracking-tighter italic leading-none">{settings.site_name || "SoulThread"}</h2>
                      <span className="text-[6px] font-black uppercase tracking-[0.4em] text-gold mt-1">{settings.site_tagline || "Wear Your Soul"}</span>
                    </div>
                  </div>
                  <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-8">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Account</h3>
                      <Link 
                        to="/account"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-3 text-lg font-bold uppercase tracking-widest text-black"
                      >
                        <UserIcon className="w-5 h-5 text-gold" />
                        My Profile
                      </Link>
                    </div>

                    <div className="space-y-6">
                      <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Categories</h3>
                      {CATEGORIES.map(cat => (
                      <Link 
                        key={cat}
                        to="/"
                        onClick={() => {
                          setSelectedCategory(cat);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`block w-full text-left text-lg font-bold uppercase tracking-widest transition-colors ${selectedCategory === cat ? 'text-black' : 'text-slate-400 hover:text-black'}`}
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
          )}
        </AnimatePresence>

      </div>
    </Router>
  );
}
