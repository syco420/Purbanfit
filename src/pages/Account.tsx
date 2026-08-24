import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User as UserIcon, Package, MapPin, CreditCard, ChevronRight, ShoppingBag, Trash2, LogOut, Camera, Calendar, Phone as PhoneIcon, Save, X, CheckCircle2, FileText, Printer, Download } from "lucide-react";
import { User, Order, Invoice } from "../types";
import { Link } from "react-router-dom";
import { SECURITY_QUESTIONS } from "../data/products";

interface AccountProps {
  user: User | null;
  onLogout: () => void;
  onUpdateProfile: (updatedUser: User) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateTrxId: (orderId: string, trxId: string) => void;
  onLogin: (user: User) => void;
  settings: Record<string, string>;
}

const Account: React.FC<AccountProps> = ({ user, onLogout, onUpdateProfile, onDeleteOrder, onUpdateTrxId, onLogin, settings }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<User>>(user || {});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [trxInputs, setTrxInputs] = useState<Record<string, string>>({});
  const [showTrxSuccess, setShowTrxSuccess] = useState(false);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [activeTab, setActiveTab] = useState<"orders" | "invoices">("orders");

  // Sync editData when user changes
  React.useEffect(() => {
    if (user) {
      setEditData(user);
    }
  }, [user]);

  const fetchInvoices = async () => {
    if (!user?.email) return;
    try {
      const res = await fetch(`/api/invoices/customer/${user.email}`);
      const data = await res.json();
      setInvoices(data);
    } catch (err) {
      console.error("Fetch invoices error:", err);
    }
  };

  const markInvoiceAsRead = async (invoiceId: string) => {
    try {
      await fetch(`/api/invoices/${invoiceId}/read`, { method: "PATCH" });
      setInvoices(prev => prev.map(inv => inv.id === invoiceId ? { ...inv, isReadByCustomer: true } : inv));
    } catch (err) {
      console.error("Mark invoice as read error:", err);
    }
  };

  const refreshUserData = async () => {
    if (!user?.email) return;
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/users/by-email/${user.email}?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        onLogin(data.user);
      }
      await fetchInvoices();
    } catch (err) {
      console.error("Refresh error:", err);
    } finally {
      setTimeout(() => setIsRefreshing(false), 1000);
    }
  };

  React.useEffect(() => {
    if (user) {
      fetchInvoices();
    }
  }, [user?.email]);

  // WebSocket for real-time updates
  React.useEffect(() => {
    if (!user?.email) return;
    
    const userEmail = user.email;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket;
    let reconnectTimeout: any;

    const connect = () => {
      ws = new WebSocket(`${protocol}//${window.location.host}`);
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'ORDERS_UPDATED') {
            refreshUserData();
          }
        } catch (e) {
          console.error("WS parse error", e);
        }
      };

      ws.onclose = () => {
        reconnectTimeout = setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      if (ws) ws.close();
      clearTimeout(reconnectTimeout);
    };
  }, [user?.email]); // Only depend on email to avoid unnecessary reconnects

  // Auth States
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot">("login");
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({ name: "", email: "", phone: "", address: "", password: "", securityQuestion: SECURITY_QUESTIONS[0], securityAnswer: "" });
  const [forgotData, setForgotData] = useState({ phone: "", securityQuestion: SECURITY_QUESTIONS[0], securityAnswer: "", newPassword: "" });
  const [showNewPasswordForm, setShowNewPasswordForm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);

  if (!user) {
    const handleLoginSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSubmitting(true);
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(loginData)
        });
        const data = await res.json();
        if (data.success) {
          // Fetch only the logged-in user's data
          const res = await fetch(`/api/users/by-email/${data.user.email}?t=${Date.now()}`, { cache: 'no-store' });
          const userData = await res.json();
          if (userData.success) {
            onLogin(userData.user);
          } else {
            onLogin(data.user);
          }
        } else {
          alert(data.message || "Login failed");
        }
      } catch (error) {
        alert("Server error. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    };

    const handleRegisterSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      
      const allowedDomains = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com"];
      const emailDomain = registerData.email.split("@")[1]?.toLowerCase();
      if (!allowedDomains.includes(emailDomain)) {
        alert("Please use a valid email address (Gmail, Yahoo, Outlook, or Hotmail).");
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(registerData)
        });
        const data = await res.json();
        if (data.success) {
          onLogin({ ...data.user, orders: data.user.orders || [] });
        } else {
          setRegistrationError(data.message || "Registration failed. Please try again.");
        }
      } catch (error) {
        setRegistrationError("Server error. Please try again later.");
      } finally {
        setIsSubmitting(false);
      }
    };

    const handleForgotSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      // Simulate verification
      if (forgotData.phone && forgotData.securityAnswer) {
        setShowNewPasswordForm(true);
      } else {
        alert("Please fill all fields correctly.");
      }
    };

    const handleResetPassword = (e: React.FormEvent) => {
      e.preventDefault();
      alert("Password reset successful! Please login with your new password.");
      setAuthMode("login");
      setShowNewPasswordForm(false);
    };

    return (
      <div className="min-h-screen pt-20 pb-20 px-4 flex items-center justify-center bg-[#fafafa] overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[3rem] p-8 lg:p-12 border border-slate-100 shadow-2xl space-y-8 my-auto"
        >
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black uppercase tracking-tighter">
              {authMode === "login" ? "Welcome to SoulThread" : authMode === "register" ? "Join SoulThread" : "Recover Account"}
            </h2>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              {authMode === "login" ? "Enter your credentials to access your premium account" : authMode === "register" ? "Create an account for a seamless shopping experience" : "Answer your security question to reset password"}
            </p>
          </div>

          {authMode === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <input 
                required
                type="email" 
                placeholder="Email Address"
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold transition-colors"
                value={loginData.email}
                onChange={e => setLoginData({...loginData, email: e.target.value})}
              />
              <input 
                required
                type="password" 
                placeholder="Password"
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold transition-colors"
                value={loginData.password}
                onChange={e => setLoginData({...loginData, password: e.target.value})}
              />
              <button 
                type="submit" 
                disabled={isSubmitting}
                className={`w-full bg-black text-white py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl ${isSubmitting ? 'opacity-50 cursor-not-allowed scale-95' : 'hover:scale-[1.02]'}`}
              >
                {isSubmitting ? "Processing..." : "Login"}
              </button>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setAuthMode("register")} className="text-[8px] font-black uppercase tracking-widest text-slate-400 hover:text-black">Create Account</button>
                <button type="button" onClick={() => setAuthMode("forgot")} className="text-[8px] font-black uppercase tracking-widest text-slate-400 hover:text-black">Forgot Password?</button>
              </div>
            </form>
          )}

          {authMode === "register" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <input required type="text" placeholder="Full Name" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={registerData.name} onChange={e => setRegisterData({...registerData, name: e.target.value})} />
              <input required type="email" placeholder="Email Address" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={registerData.email} onChange={e => setRegisterData({...registerData, email: e.target.value})} />
              <input required type="tel" placeholder="Mobile Number" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={registerData.phone} onChange={e => setRegisterData({...registerData, phone: e.target.value})} />
              <textarea placeholder="Full Address (Optional)" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold resize-none" rows={2} value={registerData.address} onChange={e => setRegisterData({...registerData, address: e.target.value})} />
              <input required type="password" placeholder="Password" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={registerData.password} onChange={e => setRegisterData({...registerData, password: e.target.value})} />
              
              <div className="space-y-2">
                <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Security Question (Mandatory)</label>
                <select 
                  required
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold"
                  value={registerData.securityQuestion}
                  onChange={e => setRegisterData({...registerData, securityQuestion: e.target.value})}
                >
                  <option value="">Select Question</option>
                  {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
                </select>
              </div>
              <input required type="text" placeholder="Your Answer" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={registerData.securityAnswer} onChange={e => setRegisterData({...registerData, securityAnswer: e.target.value})} />

              <button 
                type="submit" 
                disabled={isSubmitting}
                className={`w-full bg-black text-white py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl ${isSubmitting ? 'opacity-50 cursor-not-allowed scale-95' : 'hover:scale-[1.02]'}`}
              >
                {isSubmitting ? "Processing..." : "Register"}
              </button>
              <button type="button" onClick={() => setAuthMode("login")} className="w-full text-[8px] font-black uppercase tracking-widest text-slate-400 hover:text-black pt-2">Already have an account? Login</button>
            </form>
          )}

          {authMode === "forgot" && (
            <div className="space-y-6">
              {!showNewPasswordForm ? (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <input required type="tel" placeholder="Registered Mobile Number" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={forgotData.phone} onChange={e => setForgotData({...forgotData, phone: e.target.value})} />
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Select Your Security Question</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold"
                      value={forgotData.securityQuestion}
                      onChange={e => setForgotData({...forgotData, securityQuestion: e.target.value})}
                    >
                      {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
                    </select>
                  </div>
                  <input required type="text" placeholder="Your Answer" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={forgotData.securityAnswer} onChange={e => setForgotData({...forgotData, securityAnswer: e.target.value})} />
                  <button type="submit" className="w-full bg-black text-white py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-transform shadow-xl">
                    Verify Identity
                  </button>
                  <button type="button" onClick={() => setAuthMode("login")} className="w-full text-[8px] font-black uppercase tracking-widest text-slate-400 hover:text-black pt-2">Back to Login</button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 mb-4">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest text-center">Identity Verified! Set your new password.</p>
                  </div>
                  <input required type="password" placeholder="New Password" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" value={forgotData.newPassword} onChange={e => setForgotData({...forgotData, newPassword: e.target.value})} />
                  <button type="submit" className="w-full bg-emerald-500 text-white py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-transform shadow-xl">
                    Update Password
                  </button>
                </form>
              )}
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  const handleSaveProfile = () => {
    onUpdateProfile({ ...user, ...editData });
    setIsEditing(false);
  };

  const handleTrxSubmit = async (orderId: string) => {
    if (trxInputs[orderId]) {
      try {
        await fetch(`/api/orders/${orderId}/trx`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ trx_id: trxInputs[orderId] })
        });
        onUpdateTrxId(orderId, trxInputs[orderId]);
        setShowTrxSuccess(true);
      } catch (error) {
        console.error("Failed to update TrxID on backend", error);
        alert("Failed to submit TrxID. Please try again.");
      }
    }
  };

  return (
    <div className="min-h-screen pt-12 pb-20 px-4 bg-[#fafafa]">
      <div className="max-w-6xl mx-auto">
        {/* Profile Header */}
        <header className="bg-white rounded-[3rem] p-8 lg:p-12 border border-slate-100 shadow-sm mb-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gold/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
          
          <div className="relative flex flex-col md:flex-row items-center md:items-end justify-between gap-8">
            <div className="flex flex-col md:flex-row items-center gap-8 text-center md:text-left">
              <div className="relative group">
                <div className="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center border-4 border-white shadow-2xl overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon className="w-12 h-12 text-slate-200" />
                  )}
                </div>
                <button 
                  onClick={() => setIsEditing(true)}
                  className="absolute bottom-0 right-0 p-3 bg-black text-white rounded-full shadow-lg hover:scale-110 transition-transform"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <span className="text-[10px] font-black text-gold uppercase tracking-[0.4em] bg-gold/10 px-3 py-1 rounded-full">Honorable Member</span>
                </div>
                <h1 className="text-4xl lg:text-5xl font-black uppercase tracking-tighter text-black leading-none">{user.name}</h1>
                <p className="text-slate-400 text-sm font-bold tracking-widest">{user.email}</p>
                {user.address && (
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">
                    <MapPin className="w-3 h-3" />
                    {user.address}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => {
                  setActiveTab("invoices");
                  const element = document.getElementById('account-tabs');
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                  }
                  // Mark all as read when clicking the main button
                  invoices.forEach(inv => {
                    if (!inv.isReadByCustomer) markInvoiceAsRead(inv.id);
                  });
                }}
                className="relative flex items-center gap-2 bg-black text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl"
              >
                <FileText className="w-4 h-4 text-gold" />
                Invoices
                {invoices.some(inv => !inv.isReadByCustomer) && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border-2 border-white"></span>
                  </span>
                )}
              </button>
              <button 
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 bg-slate-50 text-black px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-colors"
              >
                Edit Profile
              </button>
              <button 
                onClick={onLogout}
                className="flex items-center gap-2 bg-red-50 text-red-600 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-red-100 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>

          {/* Profile Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 pt-12 border-t border-slate-50">
            <div className="space-y-1">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Orders</p>
              <p className="text-2xl font-black text-black">{(user.orders || []).length}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Member Since</p>
              <p className="text-2xl font-black text-black">
                {user.created_at ? new Date(user.created_at).getFullYear() : '2025'}
              </p>
            </div>
            {user.phone && (
              <div className="space-y-1">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Phone</p>
                <p className="text-lg font-black text-black">{user.phone}</p>
              </div>
            )}
            {user.dob && (
              <div className="space-y-1">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Birthday</p>
                <p className="text-lg font-black text-black">{user.dob}</p>
              </div>
            )}
          </div>
        </header>

        {/* Edit Profile Modal */}
        <AnimatePresence>
          {isEditing && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-y-auto">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEditing(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 lg:p-12 shadow-2xl my-auto"
              >
                <h3 className="text-2xl font-black uppercase tracking-tighter mb-8">Edit Profile</h3>
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 no-scrollbar">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
                    <div className="relative">
                      <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold focus:outline-none focus:border-gold transition-colors"
                        value={editData.name || ""}
                        onChange={e => setEditData({...editData, name: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Phone Number</label>
                    <div className="relative">
                      <PhoneIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                      <input 
                        type="tel" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold focus:outline-none focus:border-gold transition-colors"
                        value={editData.phone || ""}
                        onChange={e => setEditData({...editData, phone: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Date of Birth</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                      <input 
                        type="date" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold focus:outline-none focus:border-gold transition-colors"
                        value={editData.dob || ""}
                        onChange={e => setEditData({...editData, dob: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Profile Photo</label>
                    <div className="relative">
                      <input 
                        type="file" 
                        accept="image/*"
                        className="hidden"
                        id="avatar-upload"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setEditData({...editData, avatar: reader.result as string});
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <label 
                        htmlFor="avatar-upload"
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold text-slate-400 cursor-pointer flex items-center gap-3 hover:bg-slate-100 transition-colors"
                      >
                        <Camera className="w-4 h-4" />
                        {editData.avatar ? "Change Photo" : "Upload from Device"}
                      </label>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Full Address</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-4 w-4 h-4 text-slate-300" />
                      <textarea 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold focus:outline-none focus:border-gold transition-colors resize-none"
                        rows={2}
                        value={editData.address || ""}
                        onChange={e => setEditData({...editData, address: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Security Question</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold"
                      value={editData.securityQuestion || SECURITY_QUESTIONS[0]}
                      onChange={e => setEditData({...editData, securityQuestion: e.target.value})}
                    >
                      {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Security Answer</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold"
                      value={editData.securityAnswer || ""}
                      onChange={e => setEditData({...editData, securityAnswer: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">New Password (Optional)</label>
                    <input 
                      type="password" 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold"
                      value={editData.password || ""}
                      onChange={e => setEditData({...editData, password: e.target.value})}
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-8">
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="flex-1 py-4 rounded-xl border border-slate-100 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveProfile}
                    className="flex-1 py-4 bg-black text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl"
                  >
                    Save Changes
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Order History & Invoices Tabs */}
        <div id="account-tabs" className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setActiveTab("orders")}
                className={`text-xl font-black uppercase tracking-widest transition-all ${activeTab === "orders" ? "text-black" : "text-slate-300 hover:text-slate-400"}`}
              >
                Order History
              </button>
              <div className="w-[1px] h-6 bg-slate-200" />
              <button 
                onClick={() => {
                  setActiveTab("invoices");
                  invoices.forEach(inv => {
                    if (!inv.isReadByCustomer) markInvoiceAsRead(inv.id);
                  });
                }}
                className={`text-xl font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === "invoices" ? "text-black" : "text-slate-300 hover:text-slate-400"}`}
              >
                Invoices
                {invoices.some(inv => !inv.isReadByCustomer) && (
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                  </span>
                )}
              </button>
            </div>
            <div className="h-[1px] flex-1 bg-slate-200" />
            <button 
              onClick={refreshUserData}
              disabled={isRefreshing}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all ${isRefreshing ? 'bg-gold text-black animate-pulse' : 'bg-white border border-slate-100 text-slate-400 hover:text-black hover:border-black'}`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-black' : 'bg-emerald-500'} animate-pulse`} />
              {isRefreshing ? 'Refreshing...' : 'Live Status'}
            </button>
          </div>

          {activeTab === "orders" ? (
            <div className="grid grid-cols-1 gap-8">
              {(user.orders || []).length === 0 ? (
                <div className="bg-white rounded-[3rem] p-20 text-center border border-slate-100">
                  <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-6" />
                  <p className="text-slate-400 font-bold uppercase tracking-widest">No orders yet</p>
                </div>
              ) : (
                (user.orders || []).map((order) => (
                <motion.div 
                  key={order.id}
                  layout
                  className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden"
                >
                  {/* Blinking TrxID Alert */}
                  {["bKash", "Nagad", "Upay"].includes(order.payment_method || order.paymentMethod || "") && (!(order.trx_id || order.trxId) || (order.trx_id || order.trxId).trim() === "") && order.status !== 'Rejected' && (
                    <div className="bg-red-500 py-3 px-6 animate-pulse">
                      <p className="text-[10px] font-black text-white uppercase tracking-[0.2em] text-center">
                        You selected {order.payment_method || order.paymentMethod || "Mobile Payment"}. Order will NOT be approved until you provide TrxID. 
                        Please pay 15% advance (৳{(order.total * 0.15).toFixed(0)}) to {
                          (order.payment_method || order.paymentMethod) === 'bKash' ? settings.bkash_number :
                          (order.payment_method || order.paymentMethod) === 'Nagad' ? settings.nagad_number :
                          settings.upay_number || '+8801XXXXXXXXX'
                        }
                      </p>
                    </div>
                  )}

                  {/* Payment Confirmation Status Alert */}
                  {(order.trx_id || order.trxId) && (order.trx_id || order.trxId).trim() !== "" && !order.payment_confirmed && order.status !== 'Rejected' && (
                    <div className="bg-orange-500 py-3 px-6 animate-pulse">
                      <p className="text-[10px] font-black text-white uppercase tracking-[0.2em] text-center">
                        Wait for our confirmation. We are verifying your TrxID: {order.trx_id || order.trxId}
                      </p>
                    </div>
                  )}

                  <div className="p-8 lg:p-12 flex flex-col lg:flex-row gap-12">
                    <div className="lg:w-1/3 space-y-8">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Order ID</p>
                          <p className="text-xl font-black text-black">{order.id}</p>
                        </div>
                        <div className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                          order.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : 
                          order.status === 'Rejected' ? 'bg-red-50 text-red-600' : 
                          order.status === 'Ready to Pack' ? 'bg-blue-50 text-blue-600' :
                          order.status === 'On the Way' ? 'bg-purple-50 text-purple-600' :
                          order.status === 'Delivered' ? 'bg-green-50 text-green-600' :
                          'bg-gold/10 text-gold'
                        }`}>
                          {order.status}
                        </div>
                      </div>

                      {order.admin_note && (
                        <div className="bg-white p-6 rounded-[2rem] border-2 border-gold/30 shadow-2xl relative overflow-hidden group mb-6 animate-in fade-in slide-in-from-top-4 duration-500">
                          <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                          <div className="relative">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-gold animate-ping" />
                                <p className="text-[10px] font-black text-black uppercase tracking-[0.3em]">Official Message</p>
                              </div>
                              <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded-md">SoulThread Support</span>
                            </div>
                            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                              <p className="text-[14px] font-bold text-black italic leading-relaxed">"{order.admin_note}"</p>
                            </div>
                            <div className="mt-4 flex justify-end items-center gap-2">
                              <div className="w-1 h-1 rounded-full bg-slate-200" />
                              <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest italic">Real-time update from Admin</span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="space-y-6">
                        <div className="flex items-start gap-4">
                          <PhoneIcon className="w-5 h-5 text-slate-300 mt-1" />
                          <div className="flex-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Order Phone</p>
                            <p className="text-[11px] font-bold text-black leading-relaxed">{(order as any).customerPhone || user.phone || "Not provided"}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-4">
                          <MapPin className="w-5 h-5 text-slate-300 mt-1" />
                          <div className="flex-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Shipping Address</p>
                            <p className="text-[11px] font-bold text-black leading-relaxed">{order.address || (order as any).shipping_address}</p>
                            
                            {(order.billing_address || order.billingAddress || (order as any).billing_address) && (order.billing_address || order.billingAddress || (order as any).billing_address) !== (order.address || (order as any).shipping_address) && (
                              <div className="mt-3 pt-3 border-t border-slate-50">
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Billing Address</p>
                                <p className="text-[11px] font-bold text-black leading-relaxed">{order.billing_address || order.billingAddress || (order as any).billing_address}</p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-start gap-4">
                          <CreditCard className="w-5 h-5 text-slate-300 mt-1" />
                          <div className="flex-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Payment Details</p>
                            <p className="text-[11px] font-bold text-black uppercase tracking-widest">
                              {order.payment_method || order.paymentMethod || (order as any).payment_method}
                            </p>
                            
                            {["bKash", "Nagad", "Upay"].includes(order.payment_method || order.paymentMethod || (order as any).payment_method) ? (
                              <div className="mt-3 space-y-2">
                                {(order.trx_id || order.trxId) ? (
                                  <div className="space-y-4">
                                    <div className="flex items-center gap-2">
                                      <p className={`text-[10px] font-black uppercase tracking-widest ${order.payment_confirmed ? 'text-emerald-500' : 'text-orange-500'}`}>
                                        TrxID: {order.trx_id || order.trxId}
                                      </p>
                                      {order.payment_confirmed && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                                    </div>
                                    
                                    {order.status !== 'Rejected' && (
                                      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-xl">
                                        <p className="text-[9px] font-black text-gold uppercase tracking-[0.2em] mb-2">Payment Instruction</p>
                                        <p className="text-[11px] font-bold text-white leading-relaxed">
                                          Please pay the remaining balance of <span className="text-gold font-black text-sm">৳{(parseFloat(String(order.total || 0)) * 0.85).toFixed(0)}</span> to the delivery person at the time of delivery.
                                        </p>
                                      </div>
                                    )}

                                    {order.payment_confirmed ? (
                                      <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 animate-in fade-in zoom-in duration-500">
                                        <div className="flex justify-between items-center mb-1">
                                          <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Advance Paid (15%)</span>
                                          <span className="text-[10px] font-black text-emerald-600">৳{(parseFloat(String(order.total || 0)) * 0.15).toFixed(0)}</span>
                                        </div>
                                        <div className="flex justify-between items-center pt-1 border-t border-emerald-200/50">
                                          <span className="text-[8px] font-black text-emerald-700 uppercase tracking-widest">Remaining Balance</span>
                                          <span className="text-[12px] font-black text-emerald-700">৳{(parseFloat(String(order.total || 0)) * 0.85).toFixed(0)}</span>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest text-center italic">
                                          Wait for our confirmation...
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex gap-2">
                                    <input 
                                      type="text" 
                                      placeholder="Enter TrxID"
                                      className="flex-1 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-[10px] font-bold focus:outline-none focus:border-gold"
                                      value={trxInputs[order.id] || ""}
                                      onChange={e => setTrxInputs({...trxInputs, [order.id]: e.target.value})}
                                    />
                                    <button 
                                      onClick={() => handleTrxSubmit(order.id)}
                                      className="bg-black text-white px-4 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest"
                                    >
                                      Submit
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (order.payment_method === 'Cash on Delivery' || order.paymentMethod === 'Cash on Delivery' || (order as any).payment_method === 'Cash on Delivery') && (
                              <div className="mt-3 bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                                <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-2">Cash on Delivery</p>
                                <p className="text-[11px] font-bold text-emerald-700 leading-relaxed">
                                  You have chosen Cash on Delivery. Please pay the total amount of <span className="font-black">৳{parseFloat(String(order.total || 0)).toLocaleString()}</span> to our delivery partner when you receive your package.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-8 border-t border-slate-50 flex justify-between items-end">
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Amount</p>
                          <p className="text-4xl font-black text-black">৳{order.total.toLocaleString()}</p>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={() => {
                              const invoice = invoices.find(inv => inv.orderId === order.id);
                              if (invoice) {
                                setSelectedInvoice(invoice);
                                markInvoiceAsRead(invoice.id);
                              } else {
                                alert("Invoice not generated yet. Please wait for admin approval.");
                              }
                            }}
                            className="flex items-center gap-2 bg-gold text-black px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-gold/20"
                          >
                            <FileText className="w-4 h-4" />
                            View Invoice
                          </button>
                          
                          {order.status === "Pending" && (
                            <button 
                              onClick={() => setShowDeleteConfirm(order.id)}
                              className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-sm"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-2/3">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">Items in this order</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {(order.items || []).map((item, idx) => (
                          <div key={idx} className="flex gap-6 p-6 bg-slate-50 rounded-[2rem] border border-slate-100 group hover:bg-white hover:shadow-xl transition-all duration-500">
                            <div className="w-20 h-28 bg-white rounded-2xl overflow-hidden flex-shrink-0 border border-slate-100 shadow-sm">
                              <img src={item.image || undefined} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                            </div>
                            <div className="flex flex-col justify-center">
                              <p className="text-sm font-black text-black leading-tight mb-2">{item.name}</p>
                              <div className="flex gap-2 mb-3">
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest bg-white px-2 py-1 rounded-md border border-slate-100">{item.selectedSize}</span>
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest bg-white px-2 py-1 rounded-md border border-slate-100">{item.selectedColor}</span>
                              </div>
                              <p className="text-sm font-black text-gold">৳{item.price.toLocaleString()}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {invoices.length === 0 ? (
              <div className="col-span-full bg-white rounded-[3rem] p-20 text-center border border-slate-100">
                <FileText className="w-12 h-12 text-slate-200 mx-auto mb-6" />
                <p className="text-slate-400 font-bold uppercase tracking-widest">No invoices yet</p>
              </div>
            ) : (
              invoices.map((invoice) => (
                <motion.div 
                  key={invoice.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden"
                  onClick={() => {
                    setSelectedInvoice(invoice);
                    if (!invoice.isReadByCustomer) markInvoiceAsRead(invoice.id);
                  }}
                >
                  {!invoice.isReadByCustomer && (
                    <div className="absolute top-4 right-4 h-3 w-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
                  )}
                  <div className="flex items-center gap-4 mb-6">
                    <div className="p-4 bg-slate-50 text-black rounded-2xl group-hover:bg-black group-hover:text-gold transition-colors">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{invoice.id}</p>
                      <h3 className="text-lg font-black uppercase tracking-tighter italic">Invoice</h3>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Date</span>
                      <span className="text-[10px] font-bold text-black">{new Date(invoice.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Order ID</span>
                      <span className="text-[10px] font-bold text-black">{invoice.orderId}</span>
                    </div>
                    <div className="pt-4 border-t border-slate-50 flex justify-between items-center">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Amount</span>
                      <span className="text-xl font-black text-black">৳{invoice.total.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center justify-center gap-2 text-[8px] font-black uppercase tracking-widest text-gold opacity-0 group-hover:opacity-100 transition-opacity">
                    View Professional Invoice <ChevronRight className="w-3 h-3" />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Professional Invoice Modal */}
      <AnimatePresence>
        {selectedInvoice && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedInvoice(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-4xl rounded-[3rem] shadow-2xl overflow-hidden my-auto"
            >
              {/* Invoice Header */}
              <div className="bg-black p-12 text-white flex flex-col md:flex-row justify-between items-start gap-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gold rounded-xl flex items-center justify-center">
                      <ShoppingBag className="w-6 h-6 text-black" />
                    </div>
                    <h2 className="text-3xl font-black uppercase tracking-tighter italic">SoulThread</h2>
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em]">Premium Clothing Brand</p>
                </div>
                <div className="text-right space-y-2">
                  <h1 className="text-5xl font-black uppercase tracking-tighter italic text-gold">INVOICE</h1>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">#{selectedInvoice.id}</p>
                </div>
              </div>

              {/* Invoice Body */}
              <div className="p-12 space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Bill To</p>
                    <div className="space-y-1">
                      <h3 className="text-xl font-black text-black uppercase tracking-tight">{selectedInvoice.customerName}</h3>
                      <p className="text-xs font-bold text-slate-500">{selectedInvoice.customerEmail}</p>
                      <p className="text-xs font-bold text-slate-500">{selectedInvoice.customerPhone}</p>
                      <p className="text-xs font-bold text-slate-500 leading-relaxed max-w-xs">{selectedInvoice.billingAddress || selectedInvoice.address}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Ship To</p>
                    <div className="space-y-1">
                      <h3 className="text-xl font-black text-black uppercase tracking-tight">{selectedInvoice.customerName}</h3>
                      <p className="text-xs font-bold text-slate-500 leading-relaxed max-w-xs">{selectedInvoice.address}</p>
                      {selectedInvoice.location && (
                        <p className="text-[10px] font-black text-gold uppercase tracking-widest mt-2">{selectedInvoice.location}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Invoice Details</p>
                    <div className="space-y-2">
                      <div className="flex gap-8">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</span>
                        <span className="text-xs font-bold text-black">{new Date(selectedInvoice.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                      </div>
                      <div className="flex gap-8">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Order ID</span>
                        <span className="text-xs font-bold text-black">{selectedInvoice.orderId}</span>
                      </div>
                      {selectedInvoice.location && (
                        <div className="flex gap-8">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Destination</span>
                          <span className="text-xs font-bold text-black uppercase tracking-widest">{selectedInvoice.location}</span>
                        </div>
                      )}
                      <div className="flex gap-8">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment</span>
                        <span className="text-xs font-bold text-black uppercase tracking-widest">{selectedInvoice.paymentMethod}</span>
                      </div>
                      {(selectedInvoice.trxId || selectedInvoice.trx_id) && (
                        <div className="flex gap-8">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TrxID</span>
                          <span className="text-xs font-bold text-black uppercase tracking-widest">{selectedInvoice.trxId || selectedInvoice.trx_id}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-black">
                        <th className="text-left py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Description</th>
                        <th className="text-center py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Qty</th>
                        <th className="text-right py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Price</th>
                        <th className="text-right py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedInvoice.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-6">
                            <p className="text-sm font-black text-black uppercase tracking-tight">{item.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                              Size: {item.selectedSize} | Color: {item.selectedColor}
                            </p>
                          </td>
                          <td className="text-center py-6 text-sm font-bold text-black">{item.quantity}</td>
                          <td className="text-right py-6 text-sm font-bold text-black">৳{item.price.toLocaleString()}</td>
                          <td className="text-right py-6 text-sm font-black text-black">৳{(item.price * item.quantity).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="flex flex-col items-end space-y-4">
                  <div className="w-full md:w-80 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Subtotal</span>
                      <span className="text-sm font-bold text-black">৳{(selectedInvoice.total - (selectedInvoice.shippingCost || 0)).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Shipping</span>
                        {selectedInvoice.location && (
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">({selectedInvoice.location})</span>
                        )}
                      </div>
                      <span className="text-sm font-bold text-black">৳{(selectedInvoice.shippingCost || 0).toLocaleString()}</span>
                    </div>
                    <div className="pt-4 border-t-2 border-black flex justify-between items-center">
                      <span className="text-sm font-black uppercase tracking-widest">Grand Total</span>
                      <span className="text-2xl font-black text-black">৳{selectedInvoice.total.toLocaleString()}</span>
                    </div>

                    {/* Payment Breakdown */}
                    <div className="pt-4 space-y-2 border-t border-slate-100">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Amount Paid</span>
                        <span className="text-sm font-black text-emerald-600">৳{(selectedInvoice.advancePaid || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Amount Due</span>
                        <span className="text-sm font-black text-red-600">৳{(selectedInvoice.remainingAmount || selectedInvoice.total).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-12 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-8">
                  <div className="space-y-2 text-center md:text-left">
                    <p className="text-[10px] font-black uppercase tracking-widest text-black">Thank you for choosing SoulThread</p>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em]">This is a computer generated invoice and does not require a signature.</p>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => window.print()}
                      className="p-4 bg-slate-50 text-black rounded-2xl hover:bg-black hover:text-gold transition-all"
                    >
                      <Printer className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setSelectedInvoice(null)}
                      className="px-8 py-4 bg-black text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Registration Error Modal */}
      <AnimatePresence>
        {registrationError && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRegistrationError(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-[3rem] p-12 text-center shadow-2xl border border-red-100"
            >
              <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-red-500/10">
                <X className="w-12 h-12 text-red-500" />
              </div>
              <h3 className="text-3xl font-black uppercase tracking-tighter mb-4 text-red-600">Registration Failed</h3>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest leading-relaxed mb-10">
                {registrationError}
              </p>
              <button 
                onClick={() => setRegistrationError(null)}
                className="w-full py-5 bg-black text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl"
              >
                Try Again
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-[3rem] p-10 text-center shadow-2xl"
            >
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8">
                <Trash2 className="w-10 h-10 text-red-500" />
              </div>
              <h3 className="text-3xl font-black uppercase tracking-tighter mb-4">Are you sure?</h3>
              <p className="text-slate-400 text-sm font-bold uppercase tracking-widest leading-relaxed mb-10">
                Think once again. This action cannot be undone.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 py-5 rounded-2xl border border-slate-100 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    onDeleteOrder(showDeleteConfirm);
                    setShowDeleteConfirm(null);
                  }}
                  className="flex-1 py-5 bg-red-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl shadow-red-500/20"
                >
                  Delete Order
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* TrxID Success Modal */}
      <AnimatePresence>
        {showTrxSuccess && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowTrxSuccess(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-sm rounded-[3rem] p-12 text-center shadow-2xl"
            >
              <div className="w-24 h-24 bg-gold rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-gold/20">
                <CheckCircle2 className="w-12 h-12 text-black" />
              </div>
              <h3 className="text-4xl font-black uppercase tracking-tighter mb-4">Thank You!</h3>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest leading-relaxed mb-10">
                Your TrxID has been submitted successfully. Our team will verify your payment and approve the order shortly.
              </p>
              <button 
                onClick={() => setShowTrxSuccess(false)}
                className="w-full py-5 bg-black text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  </div>
);
};

export default Account;
