import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Link } from "react-router-dom";
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Users, 
  Settings, 
  Plus, 
  FileText,
  Search,
  Printer,
  Download,
  Trash2, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  DollarSign, 
  Box,
  LogOut,
  Upload,
  ChevronRight,
  ShieldCheck,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Save,
  Mail,
  Phone,
  Facebook,
  Instagram,
  Youtube,
  MessageCircle,
  Sparkles,
  Globe,
  Image as ImageIcon,
  Layers,
  Database,
  RefreshCw,
  Check,
  Copy,
  AlertCircle
} from "lucide-react";
import { CATEGORIES } from "../data/products";
import MagicNotification from "../components/MagicNotification";

const TikTokIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.9 2.9 0 0 1-2.9-2.89 2.9 2.9 0 0 1 2.9-2.89c.28 0 .54.04.79.1V8.9a6.34 6.34 0 0 0-.79-.05A6.34 6.34 0 0 0 3 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V9.05a8.2 8.2 0 0 0 4.91 1.6V7.21a4.82 4.82 0 0 1-1-.52Z" />
  </svg>
);

interface AdminStats {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  totalStock: number;
  monthlySales: any[];
  dailySales: any[];
  yearlySales: any[];
  topProducts: any[];
  leastProducts: any[];
  categoryStats: any[];
  lowStockProducts: any[];
  highStockProducts: any[];
  trend: {
    current: number;
    previous: number;
    percent: number;
  };
}

const Admin: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return sessionStorage.getItem("soulthread_admin_logged_in") === "true";
  });
  const [adminUser, setAdminUser] = useState<any>(() => {
    const saved = sessionStorage.getItem("soulthread_admin_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [admins, setAdmins] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
  const [showInvoiceConfirm, setShowInvoiceConfirm] = useState<{ show: boolean, order: any } | null>(null);
  const [showDeleteOrderConfirm, setShowDeleteOrderConfirm] = useState<{show: boolean, orderId: string} | null>(null);
  const [showFirstLoginWelcome, setShowFirstLoginWelcome] = useState(false);
  const [magicNotification, setMagicNotification] = useState<{ show: boolean, message: string, type: "success" | "error" }>({
    show: false,
    message: "",
    type: "success"
  });
  
  // Password visibility states
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [showCreateAdminPass, setShowCreateAdminPass] = useState(false);
  
  // WebSocket for real-time updates
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'ORDERS_UPDATED') {
        fetchOrders();
        fetchStats();
      }
      if (data.type === 'PRODUCTS_UPDATED') {
        fetchProducts();
        fetchStats();
      }
    };

    return () => ws.close();
  }, []);
  
  // Password change state
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [editingAdminPass, setEditingAdminPass] = useState<number | null>(null);
  const [newAdminPass, setNewAdminPass] = useState("");

  const [newProduct, setNewProduct] = useState({
    name: "",
    price: "",
    category: CATEGORIES.find(c => c !== "All") || CATEGORIES[0],
    description: "",
    whybest: "",
    fabric: "",
    gsm: "",
    stock: "",
    image: "",
    images: [] as string[],
    colors: ["Black", "White", "Navy", "Red", "Blue", "Green", "Yellow", "Grey", "Maroon", "Olive"] as string[],
    is_new_arrival: false,
    is_magical: false
  });

  useEffect(() => {
    if (isLoggedIn) {
      fetchStats();
      fetchProducts();
      fetchOrders();
      fetchCustomers();
      fetchAdmins();
      fetchInvoices();
      fetchSettings();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn && adminUser) {
      const restrictedRoles = ['Editor', 'Moderator'];
      const allowedTabs = ["products", "orders"];
      if (restrictedRoles.includes(adminUser.role) && !allowedTabs.includes(activeTab)) {
        setActiveTab("products");
      }
    }
  }, [isLoggedIn, adminUser, activeTab]);

  const fetchStats = async () => {
    const res = await fetch(`/api/stats?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setStats(data);
  };

  const fetchProducts = async () => {
    const res = await fetch(`/api/products?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setProducts(data);
  };

  useEffect(() => {
    if (adminUser?.isFirstLogin) {
      setShowFirstLoginWelcome(true);
      // Mark as seen in session storage to prevent re-showing in same session
      const updatedUser = { ...adminUser, isFirstLogin: false };
      setAdminUser(updatedUser);
      sessionStorage.setItem('adminUser', JSON.stringify(updatedUser));
    }
  }, [adminUser]);

  const fetchOrders = async () => {
    const res = await fetch(`/api/orders?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setOrders(data);
  };

  const fetchCustomers = async () => {
    const res = await fetch(`/api/customers?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setCustomers(data);
  };

  const fetchAdmins = async () => {
    const res = await fetch(`/api/admins?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setAdmins(data);
  };

  const fetchSettings = async () => {
    const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setSettings(data);
  };

  const fetchInvoices = async () => {
    const res = await fetch(`/api/invoices?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    setInvoices(data);
  };

  const [supabaseStatus, setSupabaseStatus] = useState<any>(null);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const fetchSupabaseStatus = async () => {
    try {
      const res = await fetch(`/api/supabase/status?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      setSupabaseStatus(data);
    } catch (e) {
      console.error("Failed to fetch Supabase status", e);
    }
  };

  const handleSyncSupabase = async () => {
    setIsSyncingSupabase(true);
    try {
      const res = await fetch("/api/supabase/sync", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setMagicNotification({
          show: true,
          message: "Data successfully synchronized to Supabase Cloud Database! (সকল ডাটা সুপাবেস ক্লাউডে সিঙ্ক হয়েছে)",
          type: "success"
        });
        fetchSupabaseStatus();
      } else {
        throw new Error(data.error || "Sync failed");
      }
    } catch (err: any) {
      setMagicNotification({
        show: true,
        message: `Sync notice: ${err.message}`,
        type: "error"
      });
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  useEffect(() => {
    if (activeTab === "settings") {
      fetchSupabaseStatus();
    }
  }, [activeTab]);

  const [showChatModal, setShowChatModal] = useState<{ show: boolean, orderId: string, currentNote: string, status: string } | null>(null);
  const [chatMessage, setChatMessage] = useState("");
  const [showRejectModal, setShowRejectModal] = useState<{ show: boolean, orderId: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: username, password })
      });
      const data = await res.json();
      if (data.success) {
        setIsLoggedIn(true);
        setAdminUser(data.admin);
        sessionStorage.setItem("soulthread_admin_logged_in", "true");
        sessionStorage.setItem("soulthread_admin_user", JSON.stringify(data.admin));
      } else {
        setMagicNotification({
          show: true,
          message: data.message || "Invalid credentials. Please check your username and password.",
          type: "error"
        });
      }
    } catch (error: any) {
      console.error("Login error:", error);
      setMagicNotification({
        show: true,
        message: "Failed to connect to the server. Please check your connection and try again.",
        type: "error"
      });
    }
  };

  const downloadPDF = async (invoiceId: string) => {
    const element = document.getElementById(`invoice-content-${invoiceId}`);
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff"
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`SoulThread-Invoice-${invoiceId}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      setMagicNotification({
        show: true,
        message: "Failed to generate PDF. Please try again.",
        type: "error"
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass && newPass !== confirmPass) {
      return setMagicNotification({
        show: true,
        message: "Passwords do not match. Please try again.",
        type: "error"
      });
    }
    
    const res = await fetch("/api/admin/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        username: adminUser.username, 
        currentPassword: currentPass, 
        newPassword: newPass || undefined,
        newUsername: adminUser.role === 'SuperAdmin' ? newUsername || undefined : undefined
      })
    });
    if (res.ok) {
      setMagicNotification({
        show: true,
        message: "Your credentials have been updated successfully!",
        type: "success"
      });
      if (newUsername && adminUser.role === 'SuperAdmin') {
        setAdminUser({ ...adminUser, username: newUsername });
      }
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setNewUsername("");
    } else {
      const data = await res.json();
      setMagicNotification({
        show: true,
        message: data.error || "Failed to update credentials",
        type: "error"
      });
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings)
    });
    if (res.ok) {
      setMagicNotification({
        show: true,
        message: "Your configuration has been magically updated!",
        type: "success"
      });
    } else {
      setMagicNotification({
        show: true,
        message: "Something went wrong with the magic. Please try again.",
        type: "error"
      });
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isMultiple: boolean = false) => {
    const files = e.target.files;
    if (!files) return;

    const processFile = (file: File) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    };

    if (isMultiple) {
      Promise.all(Array.from(files).map(processFile)).then(results => {
        if (editingProduct) {
          setEditingProduct({ ...editingProduct, images: [...(editingProduct.images || []), ...results] });
        } else {
          setNewProduct({ ...newProduct, images: [...(newProduct.images || []), ...results] });
        }
      });
    } else {
      processFile(files[0]).then(result => {
        if (editingProduct) {
          setEditingProduct({ ...editingProduct, image: result });
        } else {
          setNewProduct({ ...newProduct, image: result });
        }
      });
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newProduct,
        price: Number(newProduct.price) || 0,
        stock: Number(newProduct.stock) || 0
      })
    });
    if (res.ok) {
      setMagicNotification({
        show: true,
        message: "Product added to the collection successfully!",
        type: "success"
      });
      setNewProduct({
        name: "",
        price: "",
        category: CATEGORIES.find(c => c !== "All") || CATEGORIES[0],
        description: "",
        whybest: "",
        fabric: "",
        gsm: "",
        stock: "",
        image: "",
        images: [],
        colors: ["Black", "White", "Navy"],
        is_new_arrival: false,
        is_magical: false
      });
      fetchProducts();
      fetchStats();
    } else {
      const data = await res.json();
      setMagicNotification({
        show: true,
        message: `Failed to add product: ${data.error || 'Unknown error'}`,
        type: "error"
      });
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const res = await fetch(`/api/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editingProduct,
          price: Number(editingProduct.price) || 0,
          stock: Number(editingProduct.stock) || 0,
          is_new_arrival: !!editingProduct.is_new_arrival,
          is_magical: !!editingProduct.is_magical,
          images: editingProduct.images || []
        })
      });
      if (res.ok) {
        setMagicNotification({
          show: true,
          message: "Product updated successfully!",
          type: "success"
        });
        setEditingProduct(null);
        fetchProducts();
        fetchStats();
      } else {
        const err = await res.json();
        setMagicNotification({
          show: true,
          message: `Failed to update: ${err.error || 'Unknown error'}`,
          type: "error"
        });
      }
    } catch (error) {
      console.error("Update error:", error);
      setMagicNotification({
        show: true,
        message: "Failed to update product due to a magical error.",
        type: "error"
      });
    }
  };

  const [showAdminSuccess, setShowAdminSuccess] = useState(false);
  const [lastCreatedAdmin, setLastCreatedAdmin] = useState<any>(null);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = (e.target as any).email.value;
    const password = (e.target as any).password.value;
    const role = (e.target as any).role.value;
    const name = (e.target as any).name.value;

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role, phone: "", address: "", securityQuestion: "", securityAnswer: "" })
    });
    if (res.ok) {
      const data = await res.json();
      setLastCreatedAdmin({ name, email, role, password });
      setShowAdminSuccess(true);
      (e.target as any).reset();
      fetchAdmins();
    } else {
      const data = await res.json();
      setMagicNotification({
        show: true,
        message: data.message || "Failed to create admin",
        type: "error"
      });
    }
  };

  const handleUpdateUserRole = async (userId: number, role: string) => {
    const res = await fetch(`/api/users/${userId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role })
    });
    if (res.ok) {
      fetchCustomers();
    }
  };

  const handleUpdateAdminRole = async (adminId: number, role: string) => {
    const res = await fetch(`/api/admins/${adminId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role })
    });
    if (res.ok) {
      fetchAdmins();
    }
  };

  const handleAdminPasswordChange = async (userId: number) => {
    if (!newAdminPass) return;
    const res = await fetch("/api/admin/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: adminUser.username,
        currentPassword: password,
        newPassword: newAdminPass,
        targetUserId: userId
      })
    });
    if (res.ok) {
      setMagicNotification({
        show: true,
        message: "Password updated successfully!",
        type: "success"
      });
      setEditingAdminPass(null);
      setNewAdminPass("");
    } else {
      const data = await res.json();
      setMagicNotification({
        show: true,
        message: data.message || "Failed to update password",
        type: "error"
      });
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (confirm("Are you sure?")) {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
      fetchProducts();
      fetchStats();
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      const res = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setOrders(orders.filter(o => o.id !== id));
        setMagicNotification({ show: true, message: "Order deleted successfully!", type: "success" });
        setShowDeleteOrderConfirm(null);
      } else {
        setMagicNotification({ show: true, message: "Failed to delete order.", type: "error" });
      }
    } catch (err) {
      setMagicNotification({ show: true, message: "Error deleting order.", type: "error" });
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: string, note?: string) => {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, admin_note: note })
    });
    
    if (res.ok && (status === 'Approved' || status === 'Delivered')) {
      const order = orders.find(o => o.id === id);
      if (order) {
        setShowInvoiceConfirm({ show: true, order });
      }
    }
    
    fetchOrders();
    fetchStats();
  };

  const handleConfirmPayment = async (id: string, confirmed: boolean) => {
    const res = await fetch(`/api/orders/${id}/confirm-payment`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed })
    });
    
    if (res.ok && confirmed) {
      const order = orders.find(o => o.id === id);
      if (order) {
        setShowInvoiceConfirm({ show: true, order });
      }
    }
    
    fetchOrders();
    fetchStats();
  };

  const handleGenerateInvoice = async (order: any) => {
    const getShippingCost = (location: string) => {
      if (location === "Inside Dhaka") return 80;
      if (location === "Cumilla") return 50;
      return 140;
    };

    const shippingCost = getShippingCost(order.location);
    const isMobilePayment = ["bKash", "Nagad", "Upay"].includes(order.payment_method || order.paymentMethod);
    const advancePaid = isMobilePayment ? Math.round(order.total * 0.15) : 0;
    const remainingAmount = order.total - advancePaid;

    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        customerName: order.customer_name,
        customerEmail: order.customer_email,
        customerPhone: order.customer_phone,
        total: order.total,
        items: order.items,
        address: order.address || order.shipping_address,
        billingAddress: order.billing_address || order.billingAddress || order.address || order.shipping_address,
        paymentMethod: order.payment_method || order.paymentMethod,
        trxId: order.trx_id || order.trxId,
        status: order.status,
        location: order.location,
        shippingCost: shippingCost,
        advancePaid: advancePaid,
        remainingAmount: remainingAmount
      })
    });
    if (res.ok) {
      fetchInvoices();
      setMagicNotification({ show: true, message: "Invoice generated successfully!", type: "success" });
    }
    setShowInvoiceConfirm(null);
  };

  const handleDeleteCustomer = async (id: any) => {
    try {
      const res = await fetch(`/api/customers/${id}`, {
        method: "DELETE"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchCustomers();
        setMagicNotification({ show: true, message: data.message || "Customer deleted successfully!", type: "success" });
      } else {
        setMagicNotification({ show: true, message: data.error || data.message || "Failed to delete customer.", type: "error" });
      }
    } catch (err) {
      setMagicNotification({ show: true, message: "Network error. Failed to delete customer.", type: "error" });
    }
  };

  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[2.5rem] p-10 shadow-2xl border border-slate-100"
        >
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-black/10">
              <ShieldCheck className="w-8 h-8 text-gold" />
            </div>
            <h2 className="text-3xl font-black uppercase tracking-tighter">Admin Portal</h2>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-2">Authorized Personnel Only</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input 
              required
              type="text" 
              placeholder="Email or Username" 
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
            <div className="relative">
              <input 
                required
                type={showLoginPass ? "text" : "password"} 
                placeholder="Password" 
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold pr-12"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowLoginPass(!showLoginPass)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-black transition-colors"
              >
                {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button className="w-full bg-black text-white py-5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl shadow-black/10">
              Enter Dashboard
            </button>
          </form>
          <p className="text-center mt-8 text-[8px] font-black text-slate-300 uppercase tracking-widest">
            SoulThread Admin v1.0
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <style>{`
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        input[type="number"] {
          -moz-appearance: textfield;
        }
      `}</style>

      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-100 flex flex-col p-8 sticky top-0 h-screen">
        <div className="flex items-center gap-4 mb-16">
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center border border-gold/20">
            <ShieldCheck className="w-5 h-5 text-gold" />
          </div>
          <div>
            <h1 className="text-lg font-black uppercase tracking-tighter leading-none italic">SoulThread</h1>
            <span className="text-[7px] font-black uppercase tracking-[0.3em] text-gold mt-1">Admin Panel</span>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          {[
            { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
            { id: "products", icon: Package, label: "Products" },
            { id: "orders", icon: ShoppingBag, label: "Orders" },
            { id: "invoices", icon: FileText, label: "Invoices" },
            { id: "customers", icon: Users, label: "Customers" },
            { id: "admins", icon: ShieldCheck, label: "Admins" },
            { id: "settings", icon: Settings, label: "Settings" },
          ].filter(tab => {
            if (adminUser?.role === 'Editor' || adminUser?.role === 'Moderator') {
              return ["products", "orders", "invoices"].includes(tab.id);
            }
            return true;
          }).map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === item.id ? 'bg-black text-white shadow-xl shadow-black/10' : 'text-slate-400 hover:bg-slate-50 hover:text-black'}`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-4">
          <Link 
            to="/" 
            target="_blank"
            className="w-full flex items-center gap-4 px-6 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest text-gold bg-black/5 hover:bg-black/10 transition-all"
          >
            <ExternalLink className="w-4 h-4" />
            View Site
          </Link>
          <button 
            onClick={() => {
              setIsLoggedIn(false);
              setAdminUser(null);
              sessionStorage.removeItem("soulthread_admin_logged_in");
              sessionStorage.removeItem("soulthread_admin_user");
            }}
            className="w-full flex items-center gap-4 px-6 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-50 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-12 overflow-y-auto">
        {/* Magic Notification - Global */}
        <MagicNotification 
          show={magicNotification.show}
          message={magicNotification.message}
          type={magicNotification.type}
          onClose={() => setMagicNotification({ ...magicNotification, show: false })}
        />

        <header className="flex justify-between items-end mb-12">
          <div>
            <p className="text-[10px] font-black text-gold uppercase tracking-[0.4em] mb-2">SoulThread Management</p>
            <h2 className="text-4xl font-black uppercase tracking-tighter italic">
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Logged in as</p>
              <p className="text-xs font-black uppercase tracking-tighter italic">
                {adminUser?.role === 'SuperAdmin' ? 'Main Administrator' : adminUser?.username}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white shadow-md overflow-hidden">
              <img src={adminUser?.avatar || `https://picsum.photos/seed/${adminUser?.username}/100/100`} alt="Admin" className="w-full h-full object-cover" />
            </div>
          </div>
        </header>

        {activeTab === "dashboard" && adminUser?.role !== 'Editor' && adminUser?.role !== 'Moderator' && (
          <div className="space-y-12">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { label: "Total Revenue", value: `৳${(stats?.totalSales || 0).toLocaleString()}`, icon: DollarSign, color: "bg-emerald-500" },
                { label: "Total Orders", value: stats?.totalOrders || 0, icon: ShoppingBag, color: "bg-blue-500" },
                { label: "Total Products", value: stats?.totalProducts || 0, icon: Box, color: "bg-purple-500" },
                { label: "Stock Level", value: stats?.totalStock || 0, icon: TrendingUp, color: "bg-orange-500" },
              ].map((stat, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={stat.label} 
                  className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group"
                >
                  <div className={`w-12 h-12 ${stat.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-black/5 group-hover:scale-110 transition-transform`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{stat.label}</p>
                  <h3 className="text-3xl font-black tracking-tighter italic">{stat.value}</h3>
                </motion.div>
              ))}
            </div>

            {/* Category Distribution & Inventory Health */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6">Category Distribution</h3>
                <div className="grid grid-cols-2 gap-4">
                  {(stats?.categoryStats || []).map(cat => (
                    <div key={cat.category} className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{cat.category}</p>
                        <p className="text-lg font-black italic">{cat.count} Items</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-bold text-slate-400 uppercase">Stock</p>
                        <p className="text-xs font-black text-gold">{cat.stock} Pcs</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-black uppercase tracking-widest">Inventory Health</h3>
                  <div className="group relative">
                    <div className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[8px] font-black cursor-help">?</div>
                    <div className="absolute bottom-full right-0 mb-2 w-48 p-3 bg-black text-white text-[8px] font-bold rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 leading-relaxed">
                      ইনভেন্টরি হেলথ আপনার পন্যের স্টকের অবস্থা জানায়। ১০টির কম থাকলে লাল (Low Stock) এবং ৫০টির বেশি থাকলে সবুজ (Well Stocked) দেখায়।
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-red-50 rounded-2xl border border-red-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-500 text-white rounded-lg"><Trash2 className="w-4 h-4" /></div>
                      <span className="text-xs font-black uppercase italic">Low Stock Items</span>
                    </div>
                    <span className="text-xl font-black text-red-600">{(stats?.lowStockProducts || []).length}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-500 text-white rounded-lg"><CheckCircle className="w-4 h-4" /></div>
                      <span className="text-xs font-black uppercase italic">Well Stocked Items</span>
                    </div>
                    <span className="text-xl font-black text-emerald-600">{(stats?.highStockProducts || []).length}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sales Summary Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Daily Sales */}
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  Daily Sales (Last 7 Days)
                </h3>
                <div className="space-y-4">
                  {(stats?.dailySales || []).slice(0, 7).map((day: any) => (
                    <div key={day.day} className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-[10px] font-bold text-slate-400">{day.day}</span>
                      <span className="text-xs font-black italic">৳{day.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Monthly Sales */}
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-500" />
                  Monthly Sales
                </h3>
                <div className="space-y-4">
                  {(stats?.monthlySales || []).map((month: any) => (
                    <div key={month.month} className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-[10px] font-bold text-slate-400">{month.month}</span>
                      <span className="text-xs font-black italic">৳{month.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Yearly Sales */}
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-purple-500" />
                  Yearly Sales
                </h3>
                <div className="space-y-4">
                  {(stats?.yearlySales || []).map((year: any) => (
                    <div key={year.year} className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-[10px] font-bold text-slate-400">{year.year}</span>
                      <span className="text-xs font-black italic">৳{year.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top & Least Selling Products */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6 text-emerald-500">Top Selling Products</h3>
                <div className="space-y-4">
                  {(stats?.topProducts || []).map((p: any) => (
                    <div key={p.name} className="flex justify-between items-center bg-slate-50 p-4 rounded-xl">
                      <span className="text-xs font-black uppercase italic">{p.name}</span>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400">{p.quantity} Sold</p>
                        <p className="text-xs font-black italic">৳{p.total.toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6 text-red-500">Least Selling Products</h3>
                <div className="space-y-4">
                  {(stats?.leastProducts || []).map((p: any) => (
                    <div key={p.name} className="flex justify-between items-center bg-slate-50 p-4 rounded-xl">
                      <span className="text-xs font-black uppercase italic">{p.name}</span>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400">{p.quantity} Sold</p>
                        <p className="text-xs font-black italic">৳{p.total.toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sales Trend */}
            <div className="bg-black p-10 rounded-[3rem] text-white shadow-2xl shadow-black/20">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-2xl font-black uppercase tracking-tighter italic">Sales Trend</h3>
                  <p className="text-[10px] font-black text-gold uppercase tracking-widest mt-1">Growth Analysis</p>
                </div>
                <div className={`px-6 py-3 rounded-2xl flex items-center gap-3 ${(stats?.trend?.percent || 0) >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                  <TrendingUp className={`w-5 h-5 ${(stats?.trend?.percent || 0) < 0 ? 'rotate-180' : ''}`} />
                  <span className="text-lg font-black italic">{(stats?.trend?.percent || 0).toFixed(1)}%</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-8">
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Current Month</p>
                  <p className="text-3xl font-black italic">৳{(stats?.trend?.current || 0).toLocaleString()}</p>
                </div>
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Previous Month</p>
                  <p className="text-3xl font-black italic">৳{(stats?.trend?.previous || 0).toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "products" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Inventory Stats & Low Stock */}
            <div className="space-y-6">
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6">Category Distribution</h3>
                <div className="space-y-4">
                  {CATEGORIES.filter(c => c !== "All").map(cat => {
                    const count = products.filter(p => p.category === cat).length;
                    return (
                      <div key={cat} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl">
                        <span className="text-xs font-bold">{cat}</span>
                        <span className="bg-black text-white px-3 py-1 rounded-full text-[10px] font-black">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest mb-6 text-red-500">Low Stock Alert</h3>
                <div className="space-y-4">
                  {(products || []).filter(p => p.stock < 10).map(p => (
                    <div key={p.id} className="flex items-center gap-4 p-3 bg-red-50 rounded-2xl border border-red-100">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-white shadow-sm">
                        <img src={p.image} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-black uppercase italic truncate max-w-[120px]">{p.name}</p>
                        <p className="text-[10px] font-bold text-red-600">{p.stock} Pcs Left</p>
                      </div>
                      <button 
                        onClick={() => {
                          setEditingProduct({...p});
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="p-2 bg-white text-black rounded-lg shadow-sm hover:scale-110 transition-transform"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {products.filter(p => p.stock < 10).length === 0 && (
                    <p className="text-[10px] text-slate-400 font-bold text-center py-4">All stock levels are healthy</p>
                  )}
                </div>
              </div>

              {/* Add/Edit Product Form */}
              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-xl font-black uppercase tracking-tighter italic">
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h3>
                  {editingProduct && (
                    <button 
                      onClick={() => setEditingProduct(null)}
                      className="text-[8px] font-black uppercase tracking-widest text-red-500 hover:underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <form onSubmit={editingProduct ? handleUpdateProduct : handleAddProduct} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Product Name</label>
                    <input 
                      required 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                      value={(editingProduct ? editingProduct.name : newProduct.name) || ""} 
                      onChange={e => editingProduct ? setEditingProduct({...editingProduct, name: e.target.value}) : setNewProduct({...newProduct, name: e.target.value})} 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Price (৳)</label>
                      <input 
                        required 
                        type="number" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={(editingProduct ? editingProduct.price : newProduct.price) || ""} 
                        onChange={e => editingProduct ? setEditingProduct({...editingProduct, price: e.target.value}) : setNewProduct({...newProduct, price: e.target.value})} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Stock</label>
                      <input 
                        required 
                        type="number" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={(editingProduct ? editingProduct.stock : newProduct.stock) || ""} 
                        onChange={e => editingProduct ? setEditingProduct({...editingProduct, stock: e.target.value}) : setNewProduct({...newProduct, stock: e.target.value})} 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Category</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                      value={(editingProduct ? editingProduct.category : newProduct.category) || CATEGORIES[0]} 
                      onChange={e => editingProduct ? setEditingProduct({...editingProduct, category: e.target.value}) : setNewProduct({...newProduct, category: e.target.value})}
                    >
                      {CATEGORIES.filter(c => c !== "All").map(cat => <option key={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-6 py-2">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 accent-gold"
                        checked={editingProduct ? !!editingProduct.is_new_arrival : !!newProduct.is_new_arrival}
                        onChange={e => editingProduct 
                          ? setEditingProduct({...editingProduct, is_new_arrival: e.target.checked})
                          : setNewProduct({...newProduct, is_new_arrival: e.target.checked})
                        }
                      />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-black transition-colors">Mark as New Arrival</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 accent-gold"
                        checked={editingProduct ? !!editingProduct.is_magical : !!newProduct.is_magical}
                        onChange={e => editingProduct 
                          ? setEditingProduct({...editingProduct, is_magical: e.target.checked})
                          : setNewProduct({...newProduct, is_magical: e.target.checked})
                        }
                      />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-black transition-colors">Mark as Magical</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Fabric</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 100% Cotton" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={(editingProduct ? editingProduct.fabric : newProduct.fabric) || ""} 
                        onChange={e => editingProduct ? setEditingProduct({...editingProduct, fabric: e.target.value}) : setNewProduct({...newProduct, fabric: e.target.value})} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">GSM</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 240" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={(editingProduct ? editingProduct.gsm : newProduct.gsm) || ""} 
                        onChange={e => editingProduct ? setEditingProduct({...editingProduct, gsm: e.target.value}) : setNewProduct({...newProduct, gsm: e.target.value})} 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Why this is best (Details)</label>
                    <textarea 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold resize-none" 
                      rows={3}
                      value={(editingProduct ? editingProduct.whybest : newProduct.whybest) || ""} 
                      onChange={e => editingProduct ? setEditingProduct({...editingProduct, whybest: e.target.value}) : setNewProduct({...newProduct, whybest: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Available Colors</label>
                    <div className="flex flex-wrap gap-2">
                      {["Black", "White", "Navy", "Red", "Blue", "Green", "Yellow", "Grey", "Maroon", "Olive", "Pink", "Purple", "Orange", "Beige"].map(color => {
                        const isSelected = editingProduct 
                          ? (editingProduct.colors || []).includes(color)
                          : (newProduct.colors || []).includes(color);
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => {
                              const currentColors = editingProduct ? (editingProduct.colors || []) : (newProduct.colors || []);
                              const newColors = isSelected 
                                ? currentColors.filter((c: string) => c !== color)
                                : [...currentColors, color];
                              editingProduct 
                                ? setEditingProduct({...editingProduct, colors: newColors})
                                : setNewProduct({...newProduct, colors: newColors});
                            }}
                            className={`px-3 py-2 rounded-lg text-[10px] font-bold transition-all border ${
                              isSelected 
                                ? 'bg-black text-white border-black' 
                                : 'bg-slate-50 text-slate-400 border-slate-100 hover:border-gold'
                            }`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      <label className="text-[7px] font-black uppercase tracking-widest text-slate-400 ml-1">Custom Colors (Comma separated)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Lavender, Mint, Charcoal" 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={editingProduct ? (editingProduct.colors || []).filter((c: string) => !["Black", "White", "Navy", "Red", "Blue", "Green", "Yellow", "Grey", "Maroon", "Olive", "Pink", "Purple", "Orange", "Beige"].includes(c)).join(", ") : (newProduct.colors || []).filter((c: string) => !["Black", "White", "Navy", "Red", "Blue", "Green", "Yellow", "Grey", "Maroon", "Olive", "Pink", "Purple", "Orange", "Beige"].includes(c)).join(", ")} 
                        onChange={e => {
                          const customColors = e.target.value.split(",").map(c => c.trim()).filter(c => c !== "");
                          const standardColors = (editingProduct ? (editingProduct.colors || []) : (newProduct.colors || [])).filter((c: string) => ["Black", "White", "Navy", "Red", "Blue", "Green", "Yellow", "Grey", "Maroon", "Olive", "Pink", "Purple", "Orange", "Beige"].includes(c));
                          const allColors = Array.from(new Set([...standardColors, ...customColors]));
                          editingProduct ? setEditingProduct({...editingProduct, colors: allColors}) : setNewProduct({...newProduct, colors: allColors});
                        }} 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Main Product Image</label>
                    <div className="relative group">
                      <input type="file" accept="image/*" className="hidden" id="product-img" onChange={(e) => handleImageUpload(e, false)} />
                      <label htmlFor="product-img" className="w-full h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center cursor-pointer group-hover:border-gold transition-all overflow-hidden">
                        {(editingProduct ? editingProduct.image : newProduct.image) ? (
                          <img src={editingProduct ? editingProduct.image : newProduct.image} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <>
                            <Upload className="w-6 h-6 text-slate-300 mb-2" />
                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Upload Main Image</span>
                          </>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Additional Images (Optional)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(editingProduct ? (editingProduct.images || []) : (newProduct.images || [])).map((img: string, idx: number) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-100 group">
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          <button 
                            type="button"
                            onClick={() => {
                              if (editingProduct) {
                                const newImgs = [...(editingProduct.images || [])];
                                newImgs.splice(idx, 1);
                                setEditingProduct({...editingProduct, images: newImgs});
                              } else {
                                const newImgs = [...(newProduct.images || [])];
                                newImgs.splice(idx, 1);
                                setNewProduct({...newProduct, images: newImgs});
                              }
                            }}
                            className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-2 h-2" />
                          </button>
                        </div>
                      ))}
                      <label className="aspect-square bg-slate-50 border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center cursor-pointer hover:border-gold transition-all">
                        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleImageUpload(e, true)} />
                        <Plus className="w-4 h-4 text-slate-300" />
                      </label>
                    </div>
                  </div>
                  <button className="w-full bg-black text-white py-5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl shadow-black/10 flex items-center justify-center gap-3">
                    {editingProduct ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {editingProduct ? "Update Product" : "Add Product"}
                  </button>
                </form>
              </div>
            </div>

            {/* Product List */}
            <div className="lg:col-span-2 space-y-8">
              {/* Inventory Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">Total SKUs</p>
                  <p className="text-2xl font-black italic">{products.length}</p>
                </div>
                <div className="bg-red-50 p-6 rounded-3xl border border-red-100 shadow-sm">
                  <p className="text-[8px] font-black text-red-400 uppercase tracking-widest mb-2">Low Stock</p>
                  <p className="text-2xl font-black italic text-red-600">{products.filter(p => p.stock < 10).length}</p>
                </div>
                {(stats?.categoryStats || []).slice(0, 2).map(cat => (
                  <div key={cat.category} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2">{cat.category}</p>
                    <p className="text-2xl font-black italic">{cat.count}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-xl font-black uppercase tracking-tighter italic">Existing Inventory</h3>
                  <div className="flex gap-2">
                    {CATEGORIES.map(cat => (
                      <button 
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all ${selectedCategory === cat ? 'bg-black text-white' : 'bg-slate-50 text-slate-400 hover:text-black'}`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {(products || []).filter(p => selectedCategory === 'All' || p.category === selectedCategory).map(product => (
                    <div key={product.id} className="bg-slate-50 rounded-2xl p-3 flex flex-col gap-3 group hover:bg-white hover:shadow-xl transition-all duration-300 border border-transparent hover:border-gold/20 relative">
                      <div className="aspect-square rounded-xl overflow-hidden bg-white border border-slate-100 relative shadow-inner">
                        <img src={product.image || "https://picsum.photos/200/200"} alt={product.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                           <button onClick={() => {
                             setEditingProduct({...product});
                             window.scrollTo({ top: 0, behavior: 'smooth' });
                           }} className="p-2 bg-white text-black rounded-lg hover:scale-110 transition-transform shadow-lg">
                             <Edit3 className="w-4 h-4" />
                           </button>
                           <button onClick={() => handleDeleteProduct(product.id)} className="p-2 bg-white text-red-500 rounded-lg hover:scale-110 transition-transform shadow-lg">
                             <Trash2 className="w-4 h-4" />
                           </button>
                        </div>
                        {product.stock < 10 && (
                          <div className="absolute top-1 right-1 bg-red-500 text-white text-[6px] font-black px-1.5 py-0.5 rounded shadow-lg uppercase tracking-widest">Low Stock</div>
                        )}
                        {!!product.is_new_arrival && (
                          <div className="absolute top-1 left-1 bg-gold text-black text-[6px] font-black px-1.5 py-0.5 rounded shadow-lg uppercase tracking-widest">New</div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[10px] font-black uppercase tracking-tighter italic truncate leading-tight">{product.name}</h4>
                        <div className="flex justify-between items-center mt-1">
                          <p className="text-[8px] font-black text-gold uppercase tracking-widest">৳{product.price}</p>
                          <p className={`text-[8px] font-black italic ${product.stock < 10 ? 'text-red-500' : 'text-slate-400'}`}>Qty: {product.stock}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-slate-50">
              <h3 className="text-xl font-black uppercase tracking-tighter italic">Order Management</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Order Info</th>
                    <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Customer Details</th>
                    <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Addresses</th>
                    <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Payment</th>
                    <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Status & Note</th>
                    <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(orders || []).map(order => (
                    <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-black uppercase tracking-tighter italic">#{order.id.slice(0, 8)}</p>
                          {order.status === 'Pending' && new Date(order.created_at).getTime() > Date.now() - 24 * 60 * 60 * 1000 && (
                            <span className="bg-emerald-500 text-white text-[8px] font-black px-2 py-1 rounded-full animate-pulse uppercase tracking-widest shadow-lg shadow-emerald-500/20 border border-white/50 flex items-center gap-1">
                              <div className="w-1 h-1 rounded-full bg-white animate-ping" />
                              New Order
                            </span>
                          )}
                        </div>
                        <p className="text-[8px] text-slate-400 font-bold mt-1">{new Date(order.created_at).toLocaleString()}</p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {(order.items || []).map((item: any, idx: number) => (
                            <div key={idx} className="group relative">
                              <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white overflow-hidden shadow-sm">
                                <img src={item.image || undefined} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-[6px] font-black uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                {item.name} ({item.selectedSize})
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <button 
                          onClick={() => {
                            const cust = customers.find(c => c.email === order.customer_email);
                            if (cust) {
                              setSelectedCustomer(cust);
                              setActiveTab("customers");
                            }
                          }}
                          className="text-xs font-bold text-black hover:text-gold transition-colors text-left"
                        >
                          {order.customer_name}
                        </button>
                        <p className="text-[9px] text-slate-400 font-bold">{order.customer_phone}</p>
                        <p className="text-[9px] text-slate-400 font-bold">{order.customer_email}</p>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-2">
                          <div>
                            <p className="text-[7px] font-black text-gold uppercase tracking-widest">Shipping</p>
                            <p className="text-[8px] text-slate-500 font-bold leading-tight max-w-[150px]">{order.address || order.shipping_address}</p>
                          </div>
                          <div>
                            <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Billing</p>
                            <p className="text-[8px] text-slate-500 font-bold leading-tight max-w-[150px]">{order.billing_address || order.billingAddress}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-xs font-black italic">৳{order.total}</p>
                        <div className="mt-1 flex flex-col gap-1">
                          <span className="text-[9px] font-black text-gold uppercase tracking-widest bg-black px-2 py-0.5 rounded w-fit">
                            {order.payment_method || order.paymentMethod}
                          </span>
                          <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{order.location || "N/A"}</p>
                        </div>
                        { (order.trx_id || order.trxId) && (
                          <div className="mt-1 flex items-center gap-2">
                            <span className={`text-[8px] font-black uppercase tracking-widest ${order.payment_confirmed ? 'text-emerald-500' : 'text-orange-500'}`}>
                              TrxID: {order.trx_id || order.trxId}
                            </span>
                              <div className="flex gap-1">
                                <button 
                                  onClick={() => {
                                    handleConfirmPayment(order.id, true);
                                    handleUpdateOrderStatus(order.id, 'Approved', 'Payment confirmed via TrxID.');
                                    setMagicNotification({ show: true, message: "Payment confirmed and order approved!", type: "success" });
                                  }}
                                  className={`p-1 rounded transition-all ${order.payment_confirmed ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-500'}`}
                                  title="Confirm Payment & Approve Order"
                                >
                                  <CheckCircle className="w-2.5 h-2.5" />
                                </button>
                                <button 
                                  onClick={() => {
                                    setShowRejectModal({ show: true, orderId: order.id });
                                    setRejectReason("Invalid TrxID.");
                                  }}
                                  className={`p-1 rounded transition-all ${order.payment_confirmed === false ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-red-50 hover:text-red-500'}`}
                                  title="Reject Payment & Reject Order"
                                >
                                  <XCircle className="w-2.5 h-2.5" />
                                </button>
                              </div>
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-2">
                          <span className={`inline-block px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                            order.status === 'Approved' ? 'bg-emerald-100 text-emerald-600' : 
                            order.status === 'Rejected' ? 'bg-red-100 text-red-600' : 
                            order.status === 'Ready to Pack' ? 'bg-blue-100 text-blue-600' :
                            order.status === 'On the Way' ? 'bg-purple-100 text-purple-600' :
                            order.status === 'Delivered' ? 'bg-green-100 text-green-600' :
                            'bg-orange-100 text-orange-600'
                          }`}>
                            {order.status}
                          </span>
                          {order.admin_note && (
                            <p className="text-[8px] font-bold text-slate-400 italic max-w-[120px] leading-tight">
                              Note: {order.admin_note}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={() => {
                              setShowChatModal({ show: true, orderId: order.id, currentNote: order.admin_note || "", status: 'Approved' });
                              setChatMessage(order.admin_note || "");
                            }}
                            className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all"
                            title="Approve"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleUpdateOrderStatus(order.id, 'Ready to Pack')}
                            className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all"
                            title="Ready to Pack"
                          >
                            <Box className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleUpdateOrderStatus(order.id, 'On the Way')}
                            className="p-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-600 hover:text-white transition-all"
                            title="On the Way"
                          >
                            <TrendingUp className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleUpdateOrderStatus(order.id, 'Delivered')}
                            className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-600 hover:text-white transition-all"
                            title="Delivered"
                          >
                            <ShoppingBag className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setShowRejectModal({ show: true, orderId: order.id });
                              setRejectReason("");
                            }}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setShowDeleteOrderConfirm({ show: true, orderId: order.id })}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all"
                            title="Delete Order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setShowChatModal({ show: true, orderId: order.id, currentNote: order.admin_note || "", status: order.status });
                              setChatMessage(order.admin_note || "");
                            }}
                            className="p-2 bg-black text-gold rounded-lg hover:scale-110 transition-all shadow-xl border border-gold/20 flex items-center gap-2"
                            title="Chat / Send Message to Customer"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span className="text-[8px] font-black uppercase tracking-widest">Chat</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* First Login Welcome Modal */}
        <AnimatePresence>
          {showFirstLoginWelcome && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white w-full max-w-lg rounded-[3rem] p-12 shadow-2xl text-center overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-gold via-black to-gold" />
                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8 border border-slate-100">
                  <ShieldCheck className="w-12 h-12 text-gold" />
                </div>
                <h2 className="text-3xl font-black uppercase tracking-tighter italic mb-4">Welcome, {adminUser?.name}!</h2>
                <p className="text-slate-500 font-bold mb-8 leading-relaxed">
                  You have been assigned the role of <span className="text-black font-black uppercase tracking-widest px-2 py-1 bg-slate-100 rounded text-[10px]">{adminUser?.role}</span>. 
                  This is your first time logging in. Please explore the dashboard and familiarize yourself with your permissions.
                </p>
                <button 
                  onClick={() => setShowFirstLoginWelcome(false)}
                  className="w-full bg-black text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl shadow-black/20"
                >
                  Get Started
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Order Confirmation Modal */}
        <AnimatePresence>
          {showDeleteOrderConfirm?.show && (
            <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowDeleteOrderConfirm(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl text-center"
              >
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trash2 className="w-10 h-10 text-red-500" />
                </div>
                <h3 className="text-xl font-black uppercase tracking-tighter italic mb-2">Delete Order?</h3>
                <p className="text-slate-500 font-bold mb-8">This action cannot be undone. Are you sure you want to delete this order record?</p>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setShowDeleteOrderConfirm(null)}
                    className="py-4 bg-slate-100 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleDeleteOrder(showDeleteOrderConfirm.orderId)}
                    className="py-4 bg-red-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
                  >
                    Delete Permanently
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Invoice Confirmation Modal */}
        <AnimatePresence>
          {showInvoiceConfirm?.show && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowInvoiceConfirm(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-hidden"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tighter italic">Generate Invoice?</h3>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Order ID: {showInvoiceConfirm.order.id}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <p className="text-xs font-bold text-slate-500 leading-relaxed">
                    The order has been confirmed. Would you like to generate an invoice for <span className="text-black font-black">{showInvoiceConfirm.order.customer_name}</span>? 
                    This will be saved in the Invoices section.
                  </p>
                  
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowInvoiceConfirm(null)}
                      className="flex-1 py-4 rounded-xl border border-slate-100 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-colors"
                    >
                      No, Thanks
                    </button>
                    <button 
                      onClick={() => handleGenerateInvoice(showInvoiceConfirm.order)}
                      className="flex-1 py-4 bg-black text-gold rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl"
                    >
                      Yes, Generate
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Chat Modal */}
        <AnimatePresence>
          {showChatModal?.show && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowChatModal(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-hidden"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-black rounded-2xl">
                    <Edit3 className="w-5 h-5 text-gold" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tighter italic">Chat with Customer</h3>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Order ID: {showChatModal.orderId}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Your Message</label>
                    <textarea 
                      autoFocus
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-32 resize-none" 
                      placeholder="Type your message here..."
                      value={chatMessage}
                      onChange={e => setChatMessage(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowChatModal(null)}
                      className="flex-1 py-4 rounded-xl border border-slate-100 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={async () => {
                        await handleUpdateOrderStatus(showChatModal.orderId, showChatModal.status, chatMessage);
                        setMagicNotification({ show: true, message: "Message sent to customer!", type: "success" });
                        setShowChatModal(null);
                      }}
                      className="flex-1 py-4 bg-black text-gold rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl"
                    >
                      Send Message
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Professional Invoice Modal */}
        <AnimatePresence>
          {selectedInvoice && (
            <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 overflow-y-auto">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedInvoice(null)}
                className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white w-full max-w-5xl rounded-[3.5rem] shadow-2xl overflow-hidden my-auto border border-white/20"
              >
                <div id={`invoice-content-${selectedInvoice.id}`} className="bg-white">
                  {/* Premium Header */}
                  <div className="relative bg-black p-12 overflow-hidden">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-gold/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
                  <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
                  
                  <div className="relative flex flex-col md:flex-row justify-between items-start gap-8">
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-gold rounded-2xl flex items-center justify-center shadow-2xl shadow-gold/20 rotate-3">
                          <ShoppingBag className="w-8 h-8 text-black" />
                        </div>
                        <div>
                          <h2 className="text-4xl font-black uppercase tracking-tighter italic text-white leading-none">SoulThread</h2>
                          <p className="text-[10px] font-black text-gold uppercase tracking-[0.4em] mt-2">Premium Apparel</p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dhaka, Bangladesh</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{settings.contact_email || "support@soulthread.com"}</p>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="inline-block px-6 py-2 bg-gold/10 border border-gold/20 rounded-full mb-4">
                        <span className="text-[10px] font-black text-gold uppercase tracking-widest">Official Invoice</span>
                      </div>
                      <h1 className="text-6xl font-black uppercase tracking-tighter italic text-white mb-2">#{(selectedInvoice.id || "").split('-').pop()?.slice(-6)}</h1>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Issued on {new Date(selectedInvoice.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                    </div>
                  </div>
                </div>

                {/* Invoice Content */}
                <div className="p-12">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                    {/* Left Column: Details */}
                    <div className="lg:col-span-1 space-y-10">
                      <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-gold rounded-full" /> Billing Details
                        </h4>
                        <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-3">
                          <p className="text-lg font-black text-black uppercase tracking-tight">{selectedInvoice.customerName}</p>
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold text-slate-500 flex items-center gap-2"><Mail className="w-3 h-3" /> {selectedInvoice.customerEmail}</p>
                            <p className="text-[10px] font-bold text-slate-500 flex items-center gap-2"><Phone className="w-3 h-3" /> {selectedInvoice.customerPhone}</p>
                          </div>
                          <div className="pt-3 border-t border-slate-200">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Address</p>
                            <p className="text-[10px] font-bold text-slate-600 leading-relaxed">{selectedInvoice.billingAddress || selectedInvoice.address}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-gold rounded-full" /> Shipping To
                        </h4>
                        <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-3">
                          <p className="text-[10px] font-bold text-slate-600 leading-relaxed">{selectedInvoice.address}</p>
                          <div className="inline-block px-3 py-1 bg-black text-white rounded-full">
                            <span className="text-[8px] font-black uppercase tracking-widest">{selectedInvoice.location}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-gold rounded-full" /> Payment Info
                        </h4>
                        <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Method</span>
                            <span className="text-[10px] font-black text-black uppercase">{selectedInvoice.paymentMethod}</span>
                          </div>
                          {selectedInvoice.trxId && (
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TrxID</span>
                              <span className="text-[10px] font-black text-gold uppercase">{selectedInvoice.trxId}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</span>
                            <span className="text-[10px] font-black text-emerald-500 uppercase">Paid</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Items & Totals */}
                    <div className="lg:col-span-2 space-y-10">
                      <div className="space-y-6">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-gold rounded-full" /> Purchased Items
                        </h4>
                        <div className="overflow-hidden rounded-[2rem] border border-slate-100">
                          <table className="w-full">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-100">
                                <th className="text-left py-4 px-6 text-[9px] font-black uppercase tracking-widest text-slate-400">Item Description</th>
                                <th className="text-center py-4 px-6 text-[9px] font-black uppercase tracking-widest text-slate-400">Qty</th>
                                <th className="text-right py-4 px-6 text-[9px] font-black uppercase tracking-widest text-slate-400">Price</th>
                                <th className="text-right py-4 px-6 text-[9px] font-black uppercase tracking-widest text-slate-400">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {selectedInvoice.items.map((item: any, idx: number) => (
                                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="py-5 px-6">
                                    <p className="text-xs font-black text-black uppercase tracking-tight">{item.name}</p>
                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                      {item.selectedSize} / {item.selectedColor}
                                    </p>
                                  </td>
                                  <td className="text-center py-5 px-6 text-xs font-bold text-black">{item.quantity}</td>
                                  <td className="text-right py-5 px-6 text-xs font-bold text-black">৳{item.price.toLocaleString()}</td>
                                  <td className="text-right py-5 px-6 text-xs font-black text-black">৳{(item.price * item.quantity).toLocaleString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <div className="w-full max-w-xs space-y-4">
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Subtotal</span>
                              <span>৳{(selectedInvoice.total - (selectedInvoice.shippingCost || 0)).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                              <span>Shipping ({selectedInvoice.location})</span>
                              <span>৳{(selectedInvoice.shippingCost || 0).toLocaleString()}</span>
                            </div>
                          </div>
                          
                          <div className="pt-4 border-t-2 border-black">
                            <div className="flex justify-between items-center mb-6">
                              <span className="text-xs font-black uppercase tracking-[0.2em]">Grand Total</span>
                              <span className="text-3xl font-black italic">৳{selectedInvoice.total.toLocaleString()}</span>
                            </div>
                            
                            <div className="bg-black p-6 rounded-2xl space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-[9px] font-black text-gold uppercase tracking-widest">Advance Paid</span>
                                <span className="text-xs font-black text-gold">৳{(selectedInvoice.advancePaid || 0).toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between items-center pt-2 border-t border-white/10">
                                <span className="text-[9px] font-black text-white uppercase tracking-widest">Balance Due</span>
                                <span className="text-lg font-black text-white italic">৳{(selectedInvoice.remainingAmount || 0).toLocaleString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Footer Branding */}
                  <div className="mt-16 pt-10 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5 text-gold" />
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Thank you for choosing <span className="text-black">SoulThread</span>
                      </p>
                    </div>
                    
                    <div className="flex gap-4">
                      <button 
                        onClick={() => downloadPDF(selectedInvoice.id)}
                        className="px-8 py-4 bg-gold text-black rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-gold/20 flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" /> Download PDF
                      </button>
                      <button 
                        onClick={() => window.print()}
                        className="px-8 py-4 bg-slate-100 text-black rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black hover:text-white transition-all flex items-center gap-2"
                      >
                        <Printer className="w-4 h-4" /> Print Invoice
                      </button>
                      <button 
                        onClick={() => setSelectedInvoice(null)}
                        className="px-8 py-4 bg-black text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-black/20"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
            </div>
          )}
        </AnimatePresence>
        {/* Reject Modal */}
        <AnimatePresence>
          {showRejectModal?.show && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowRejectModal(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-hidden"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-red-50 text-red-600 rounded-2xl">
                    <XCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tighter italic">Reject Order</h3>
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Order ID: {showRejectModal.orderId}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Reason for Rejection</label>
                    <textarea 
                      autoFocus
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-32 resize-none" 
                      placeholder="Explain why the order is being rejected..."
                      value={rejectReason}
                      onChange={e => setRejectReason(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowRejectModal(null)}
                      className="flex-1 py-4 rounded-xl border border-slate-100 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={async () => {
                        await handleUpdateOrderStatus(showRejectModal.orderId, 'Rejected', rejectReason || "Order rejected by admin.");
                        setMagicNotification({ show: true, message: "Order has been rejected.", type: "error" });
                        setShowRejectModal(null);
                        setRejectReason("");
                      }}
                      className="flex-1 py-4 bg-red-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-transform shadow-xl"
                    >
                      Reject Order
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {activeTab === "customers" && adminUser?.role !== 'Editor' && adminUser?.role !== 'Moderator' && (
          <div className="space-y-8">
            {selectedCustomer ? (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                <button onClick={() => setSelectedCustomer(null)} className="mb-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-black">
                  <ChevronRight className="w-4 h-4 rotate-180" /> Back to List
                </button>
                <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl flex flex-col md:flex-row gap-12">
                  <div className="w-32 h-32 rounded-[2rem] bg-slate-100 overflow-hidden border-4 border-white shadow-lg">
                    <img src={selectedCustomer.avatar || `https://picsum.photos/seed/${selectedCustomer.email}/200/200`} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 space-y-6">
                    <div>
                      <h3 className="text-3xl font-black uppercase tracking-tighter italic">{selectedCustomer.name}</h3>
                      <p className="text-sm font-bold text-slate-400">{selectedCustomer.email}</p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Spent</p>
                        <p className="text-xl font-black italic">৳{selectedCustomer.totalSpent.toLocaleString()}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Orders</p>
                        <p className="text-xl font-black italic">{selectedCustomer.orderCount}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Phone</p>
                        <p className="text-[10px] font-bold">{selectedCustomer.phone || "N/A"}</p>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Member Since</p>
                        <p className="text-[10px] font-bold">{new Date(selectedCustomer.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-widest mb-4">Order History</h4>
                      <div className="space-y-3">
                        {(selectedCustomer.orders || []).map((order: any) => (
                          <div key={order.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
                            <div>
                              <p className="text-[10px] font-black uppercase italic">#{order.id.slice(0, 8)}</p>
                              <p className="text-[8px] font-bold text-slate-400">{new Date(order.created_at).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-black italic">৳{order.total.toLocaleString()}</p>
                              <span className={`text-[7px] font-black uppercase tracking-widest ${order.status === 'Approved' ? 'text-emerald-500' : 'text-orange-500'}`}>{order.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-50">
                  <h3 className="text-xl font-black uppercase tracking-tighter italic">Customer Database</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                        <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
                        <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Activity</th>
                        <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Spent</th>
                        <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {(customers || []).map(customer => (
                        <tr key={customer.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-100 overflow-hidden">
                                <img src={customer.avatar || `https://picsum.photos/seed/${customer.email}/100/100`} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div>
                                <p className="text-xs font-black text-black uppercase italic">{customer.name}</p>
                                <p className="text-[9px] font-bold text-gold">{customer.phone || "No phone"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-[9px] text-slate-400 font-bold">{customer.email}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-xs font-black italic">{customer.orderCount} Orders</p>
                            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">Last: {customer.orders[0] ? new Date(customer.orders[0].created_at).toLocaleDateString() : 'Never'}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-xs font-black italic">৳{customer.totalSpent.toLocaleString()}</p>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => setSelectedCustomer(customer)}
                                className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-black hover:text-white transition-all"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => setDeleteConfirm(customer.id)}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all"
                                title="Delete Customer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            
                            {deleteConfirm === customer.id && (
                              <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                                <div className="bg-white p-8 rounded-[2rem] max-w-sm w-full shadow-2xl">
                                  <h4 className="text-lg font-black uppercase italic mb-2">Delete Customer?</h4>
                                  <p className="text-xs text-slate-500 font-bold mb-6">This will permanently remove {customer.name} and all their data. This action cannot be undone.</p>
                                  <div className="flex gap-3">
                                    <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3 rounded-xl border border-slate-100 text-[10px] font-black uppercase tracking-widest">Cancel</button>
                                    <button onClick={() => { handleDeleteCustomer(customer.id); setDeleteConfirm(null); }} className="flex-1 py-3 bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-200">Delete</button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "invoices" && (
          <div className="space-y-8">
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h3 className="text-xl font-black uppercase tracking-tighter italic">Invoice Records</h3>
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search by Customer Name or Order ID..." 
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3 pl-12 pr-6 text-xs font-bold focus:outline-none focus:border-gold"
                    value={invoiceSearchQuery}
                    onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Invoice ID</th>
                      <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Order ID</th>
                      <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                      <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Total</th>
                      <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                      <th className="px-8 py-4 text-[8px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {invoices
                      .filter(inv => 
                        inv.customerName.toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
                        inv.orderId.toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
                        inv.id.toLowerCase().includes(invoiceSearchQuery.toLowerCase())
                      )
                      .map(invoice => (
                        <tr key={invoice.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-6">
                            <p className="text-xs font-black uppercase tracking-tighter italic">{invoice.id}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-[10px] font-black text-slate-400 uppercase italic">#{invoice.orderId.slice(0, 8)}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-xs font-black uppercase italic">{invoice.customerName}</p>
                            <p className="text-[9px] text-slate-400 font-bold">{invoice.customerPhone}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-xs font-black italic">৳{invoice.total}</p>
                          </td>
                          <td className="px-8 py-6">
                            <p className="text-[9px] text-slate-400 font-bold">{new Date(invoice.createdAt).toLocaleDateString()}</p>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => {
                                  setSelectedInvoice(invoice);
                                }}
                                className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-black hover:text-white transition-all"
                                title="View / Print"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={async () => {
                                  const res = await fetch(`/api/invoices/${invoice.id}`, { method: 'DELETE' });
                                  if (res.ok) fetchInvoices();
                                }}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all"
                                title="Delete Invoice"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {invoices.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-8 py-12 text-center">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No invoices found</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "settings" && adminUser?.role !== 'Editor' && adminUser?.role !== 'Moderator' && (
          <div className="max-w-4xl space-y-12">
            {/* Frontend Settings */}
            <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tighter italic">Website Configuration & Branding</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                    Manage brand identity, logo, social channels, and site content in real-time.
                  </p>
                </div>
              </div>
              
              <form onSubmit={handleUpdateSettings} className="space-y-10">
                {/* 1. Brand Identity & Logo */}
                <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-gold/10 flex items-center justify-center text-gold">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest italic">Brand Identity & Logo</h4>
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Main site name, slogan, and logo settings</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Website / Brand Name (সাইটের নাম)</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        placeholder="SoulThread"
                        value={settings.site_name || ""} 
                        onChange={e => setSettings({...settings, site_name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Brand Tagline / Slogan (স্লোগান)</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        placeholder="Wear Your Soul"
                        value={settings.site_tagline || ""} 
                        onChange={e => setSettings({...settings, site_tagline: e.target.value})}
                      />
                    </div>

                    {/* Logo Config & Live Preview */}
                    <div className="md:col-span-2 space-y-3">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Website Logo (লোগো ছবি)</label>
                      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                        <div className="w-16 h-16 rounded-2xl bg-black border-2 border-gold flex items-center justify-center p-1 overflow-hidden shadow-lg shadow-gold/10 flex-shrink-0">
                          <img 
                            src={settings.site_logo || settings.logo || "https://storage.googleapis.com/file-extract.appspot.com/ais-dev-cvtpserm26cqodubtwonf6-73278674999.asia-southeast1.run.app/input_file_0.png"} 
                            alt="Logo Preview" 
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=100&q=80";
                            }}
                          />
                        </div>
                        <div className="flex-1 w-full space-y-2">
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              className="flex-1 bg-white border border-slate-200 rounded-xl py-3 px-5 text-xs font-bold focus:outline-none focus:border-gold" 
                              placeholder="Logo Image URL (e.g. https://...)"
                              value={settings.site_logo || ""} 
                              onChange={e => setSettings({...settings, site_logo: e.target.value, logo: e.target.value})}
                            />
                            <label className="bg-black text-white hover:bg-gold hover:text-black px-4 py-3 rounded-xl cursor-pointer transition-all flex items-center gap-2 text-[9px] font-black uppercase tracking-wider flex-shrink-0">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Logo</span>
                              <input 
                                type="file" 
                                className="hidden" 
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      const res = reader.result as string;
                                      setSettings({...settings, site_logo: res, logo: res});
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          </div>
                          <p className="text-[8px] font-bold text-slate-400">
                            Upload a PNG or JPG file or enter an image URL. It will instantly update across header, mobile menu, footer & loader.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Footer Brand About Text (ফুটার সম্পর্কে বিবরণ)</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-5 text-xs font-bold focus:outline-none focus:border-gold h-20" 
                        value={settings.footer_about || ""} 
                        onChange={e => setSettings({...settings, footer_about: e.target.value})}
                        placeholder="Wear Your Soul. Crafting the future of premium streetwear with a touch of elegance and quality."
                      />
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Footer Copyright Text (কপিরাইট টেক্সট)</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-5 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.copyright_text || ""} 
                        onChange={e => setSettings({...settings, copyright_text: e.target.value})}
                        placeholder="© 2026 SOULTHREAD APPAREL. ALL RIGHTS RESERVED."
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Social Media Channels */}
                <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest italic">Social Media Links & Icons</h4>
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Facebook, Instagram, TikTok, WhatsApp & YouTube</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Facebook Link & Custom Logo */}
                    <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-2">
                        <Facebook className="w-4 h-4 text-blue-600" />
                        <label className="text-[9px] font-black uppercase tracking-widest text-black">Facebook Page Link</label>
                      </div>
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:border-gold" 
                        placeholder="https://facebook.com/yourbrand"
                        value={settings.facebook_link || ""} 
                        onChange={e => setSettings({...settings, facebook_link: e.target.value})}
                      />
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <input 
                          type="text" 
                          placeholder="Optional Custom FB Icon URL" 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-bold focus:outline-none focus:border-gold"
                          value={settings.facebook_logo || ""}
                          onChange={e => setSettings({...settings, facebook_logo: e.target.value})}
                        />
                        <label className="bg-slate-100 hover:bg-slate-200 p-2.5 rounded-xl cursor-pointer transition-colors flex-shrink-0" title="Upload custom FB icon">
                          <Upload className="w-3.5 h-3.5 text-slate-600" />
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => setSettings({...settings, facebook_logo: reader.result as string});
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Instagram Link & Custom Logo */}
                    <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-2">
                        <Instagram className="w-4 h-4 text-pink-600" />
                        <label className="text-[9px] font-black uppercase tracking-widest text-black">Instagram Profile Link</label>
                      </div>
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:border-gold" 
                        placeholder="https://instagram.com/yourbrand"
                        value={settings.instagram_link || ""} 
                        onChange={e => setSettings({...settings, instagram_link: e.target.value})}
                      />
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <input 
                          type="text" 
                          placeholder="Optional Custom IG Icon URL" 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-bold focus:outline-none focus:border-gold"
                          value={settings.instagram_logo || ""}
                          onChange={e => setSettings({...settings, instagram_logo: e.target.value})}
                        />
                        <label className="bg-slate-100 hover:bg-slate-200 p-2.5 rounded-xl cursor-pointer transition-colors flex-shrink-0" title="Upload custom IG icon">
                          <Upload className="w-3.5 h-3.5 text-slate-600" />
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => setSettings({...settings, instagram_logo: reader.result as string});
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* TikTok Link & Custom Logo */}
                    <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-2">
                        <TikTokIcon className="w-4 h-4 text-black" />
                        <label className="text-[9px] font-black uppercase tracking-widest text-black">TikTok Profile Link</label>
                      </div>
                      <input 
                        type="text" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:border-gold" 
                        placeholder="https://tiktok.com/@yourbrand"
                        value={settings.tiktok_link || ""} 
                        onChange={e => setSettings({...settings, tiktok_link: e.target.value})}
                      />
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <input 
                          type="text" 
                          placeholder="Optional Custom TikTok Icon URL" 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-bold focus:outline-none focus:border-gold"
                          value={settings.tiktok_logo || ""}
                          onChange={e => setSettings({...settings, tiktok_logo: e.target.value})}
                        />
                        <label className="bg-slate-100 hover:bg-slate-200 p-2.5 rounded-xl cursor-pointer transition-colors flex-shrink-0" title="Upload custom TikTok icon">
                          <Upload className="w-3.5 h-3.5 text-slate-600" />
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => setSettings({...settings, tiktok_logo: reader.result as string});
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* WhatsApp & YouTube */}
                    <div className="space-y-4 bg-white p-5 rounded-2xl border border-slate-200">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <MessageCircle className="w-4 h-4 text-emerald-600" />
                          <label className="text-[9px] font-black uppercase tracking-widest text-black">WhatsApp Number / Link</label>
                        </div>
                        <input 
                          type="text" 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-xs font-bold focus:outline-none focus:border-gold" 
                          placeholder="+8801234567890"
                          value={settings.whatsapp_number || ""} 
                          onChange={e => setSettings({...settings, whatsapp_number: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Youtube className="w-4 h-4 text-red-600" />
                          <label className="text-[9px] font-black uppercase tracking-widest text-black">YouTube Channel Link</label>
                        </div>
                        <input 
                          type="text" 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-xs font-bold focus:outline-none focus:border-gold" 
                          placeholder="https://youtube.com/@yourbrand"
                          value={settings.youtube_link || ""} 
                          onChange={e => setSettings({...settings, youtube_link: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Hero Banner & Content Section */}
                <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest italic">Hero Banner & Homepage Titles</h4>
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Headings, subheadings, and image sliders</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Hero Banner Main Heading</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.hero_text || ""} 
                        onChange={e => setSettings({...settings, hero_text: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Hero Subtext</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.hero_subtext || ""} 
                        onChange={e => setSettings({...settings, hero_subtext: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Primary Banner Image URL</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          className="flex-1 bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                          value={settings.banner_image || ""} 
                          onChange={e => setSettings({...settings, banner_image: e.target.value})}
                        />
                        <label className="bg-slate-100 hover:bg-slate-200 p-4 rounded-xl cursor-pointer transition-colors">
                          <Upload className="w-4 h-4 text-slate-600" />
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => setSettings({...settings, banner_image: reader.result as string});
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Magical Section Title</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.magical_title || "Magical Screen"} 
                        onChange={e => setSettings({...settings, magical_title: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Curated Apparel Title</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.curated_title || "Curated Apparel"} 
                        onChange={e => setSettings({...settings, curated_title: e.target.value})}
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Banner Slider Enabled</label>
                      <select 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.banner_slider_enabled || "false"} 
                        onChange={e => setSettings({...settings, banner_slider_enabled: e.target.value})}
                      >
                        <option value="true">Enabled</option>
                        <option value="false">Disabled</option>
                      </select>
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Banner Images (Multi-upload or Comma separated URLs)</label>
                      <div className="flex flex-col gap-4">
                        <textarea 
                          className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-24" 
                          value={settings.banner_images || ""} 
                          onChange={e => setSettings({...settings, banner_images: e.target.value})}
                          placeholder='["URL1", "URL2"] or URL1, URL2'
                        />
                        <div className="flex flex-wrap gap-2">
                          <label className="bg-black text-white px-6 py-3 rounded-xl cursor-pointer text-[8px] font-black uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2">
                            <Upload className="w-3 h-3" /> Upload Images from PC
                            <input 
                              type="file" 
                              className="hidden" 
                              multiple
                              accept="image/*"
                              onChange={async (e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) {
                                  const promises = Array.from(files).map((file: File) => {
                                    return new Promise<string>((resolve) => {
                                      const reader = new FileReader();
                                      reader.onloadend = () => resolve(reader.result as string);
                                      reader.readAsDataURL(file);
                                    });
                                  });
                                  const results = await Promise.all(promises);
                                  let current = [];
                                  try {
                                    current = JSON.parse(settings.banner_images || "[]");
                                    if (!Array.isArray(current)) current = (settings.banner_images || "").split(',').map(s => s.trim()).filter(s => s);
                                  } catch (e) {
                                    current = (settings.banner_images || "").split(',').map(s => s.trim()).filter(s => s);
                                  }
                                  setSettings({...settings, banner_images: JSON.stringify([...current, ...results])});
                                }
                              }}
                            />
                          </label>
                          <button 
                            type="button"
                            onClick={() => setSettings({...settings, banner_images: "[]"})}
                            className="bg-rose-50 text-rose-500 px-6 py-3 rounded-xl text-[8px] font-black uppercase tracking-widest hover:bg-rose-100 transition-all"
                          >
                            Clear All Images
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Payment Gateway Numbers */}
                <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest italic">Payment Gateway Numbers</h4>
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Mobile banking accounts for customer checkout</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">bKash Number</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.bkash_number || ""} 
                        onChange={e => setSettings({...settings, bkash_number: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Nagad Number</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.nagad_number || ""} 
                        onChange={e => setSettings({...settings, nagad_number: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Upay Number</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.upay_number || ""} 
                        onChange={e => setSettings({...settings, upay_number: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* 5. Contact & Customer Care */}
                <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest italic">Contact Info & Customer Care</h4>
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Direct contact channels and footer quick links</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Contact Email</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.contact_email || ""} 
                        onChange={e => setSettings({...settings, contact_email: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Contact Phone</label>
                      <input 
                        type="text" 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                        value={settings.contact_phone || ""} 
                        onChange={e => setSettings({...settings, contact_phone: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Customer Care Links (Footer Display - Newline separated)</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-32" 
                        value={settings.customer_care || ""} 
                        onChange={e => setSettings({...settings, customer_care: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Contact Us Info (Footer Display - Newline separated)</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-32" 
                        value={settings.contact_us || ""} 
                        onChange={e => setSettings({...settings, contact_us: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* 6. Legal & Policy Pages */}
                <div className="p-8 bg-slate-50/80 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-700/10 flex items-center justify-center text-slate-800">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-widest italic">Policies & Page Contents</h4>
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Modal popups for size guide, shipping, returns, privacy and terms</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Size Guide Content</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-40" 
                        value={settings.size_guide || ""} 
                        onChange={e => setSettings({...settings, size_guide: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Shipping Info Content</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-40" 
                        value={settings.shipping_info || ""} 
                        onChange={e => setSettings({...settings, shipping_info: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Returns & Refunds Content</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-40" 
                        value={settings.returns_refunds || ""} 
                        onChange={e => setSettings({...settings, returns_refunds: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Contact Support Content</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-40" 
                        value={settings.contact_support || ""} 
                        onChange={e => setSettings({...settings, contact_support: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Privacy Policy</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-40" 
                        value={settings.privacy_policy || ""} 
                        onChange={e => setSettings({...settings, privacy_policy: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Terms of Service</label>
                      <textarea 
                        className="w-full bg-white border border-slate-200 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold h-40" 
                        value={settings.terms_of_service || ""} 
                        onChange={e => setSettings({...settings, terms_of_service: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button className="bg-black text-white hover:bg-gold hover:text-black px-12 py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl shadow-black/10 flex items-center gap-3">
                    <Save className="w-4 h-4" /> Save Configuration (সংরক্ষণ করুন)
                  </button>
                </div>
              </form>
            </div>

            {/* Supabase Cloud Backend Integration Status */}
            <div className="bg-slate-900 text-white p-10 rounded-[3rem] border border-slate-800 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Database className="w-48 h-48 text-emerald-400" />
              </div>

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Database className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-black uppercase tracking-tight text-white">Supabase Cloud Database</h3>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        Active & Connected
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Project: <span className="text-white font-bold">syco420's Project</span> | ID: <span className="font-mono text-emerald-400">ebaspaxsfwqwnldwsyik</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <button
                    onClick={handleSyncSupabase}
                    disabled={isSyncingSupabase}
                    className="flex-1 md:flex-initial bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncingSupabase ? 'animate-spin' : ''}`} />
                    {isSyncingSupabase ? "Syncing..." : "Sync All to Supabase (সিঙ্ক করুন)"}
                  </button>
                  <a
                    href="https://supabase.com/dashboard/project/ebaspaxsfwqwnldwsyik"
                    target="_blank"
                    rel="noreferrer"
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-5 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 border border-slate-700"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Supabase Dashboard
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80 relative z-10">
                <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/50">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Products Table</div>
                  <div className="text-sm font-black text-white flex items-center justify-between">
                    <span>{products.length} Products</span>
                    <span className="text-emerald-400 text-xs font-bold">Synced ✓</span>
                  </div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/50">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Orders Table</div>
                  <div className="text-sm font-black text-white flex items-center justify-between">
                    <span>{orders.length} Orders</span>
                    <span className="text-emerald-400 text-xs font-bold">Live Stream ✓</span>
                  </div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/50">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Customers Table</div>
                  <div className="text-sm font-black text-white flex items-center justify-between">
                    <span>{customers.length} Accounts</span>
                    <span className="text-emerald-400 text-xs font-bold">Encrypted ✓</span>
                  </div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/50">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Invoices & Settings</div>
                  <div className="text-sm font-black text-white flex items-center justify-between">
                    <span>{invoices.length} Invoices</span>
                    <span className="text-emerald-400 text-xs font-bold">Ready ✓</span>
                  </div>
                </div>
              </div>

              {/* Realtime & Setup Guidance */}
              <div className="mt-6 pt-6 border-t border-slate-800/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-slate-300 relative z-10">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span><strong>Realtime Publication:</strong> সুপাবেসের টেবিলে রিয়েলটাইম সক্রিয় করতে নিচের SQL স্ক্রিপ্টটি রান করুন।</span>
                </div>
                <a
                  href="https://supabase.com/dashboard/project/ebaspaxsfwqwnldwsyik/sql"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 underline underline-offset-4"
                >
                  Open Supabase SQL Editor <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Admin Password Change */}
            <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tighter italic">Security Settings</h3>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1 max-w-xs leading-relaxed">
                    This section allows you to update your administrative credentials. Only the main administrator can change their own ID and password.
                  </p>
                </div>
              </div>
              <form onSubmit={handleChangePassword} className="space-y-6 max-w-md">
                {adminUser.role === 'SuperAdmin' && (
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">New Admin ID (Username)</label>
                    <input 
                      type="text" 
                      placeholder="Leave blank to keep current"
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" 
                      value={newUsername}
                      onChange={e => setNewUsername(e.target.value)}
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Current Password</label>
                  <div className="relative">
                    <input 
                      required
                      type={showCurrentPass ? "text" : "password"} 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold pr-12" 
                      value={currentPass}
                      onChange={e => setCurrentPass(e.target.value)}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-black transition-colors"
                    >
                      {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">New Password</label>
                  <div className="relative">
                    <input 
                      type={showNewPass ? "text" : "password"} 
                      placeholder="Leave blank to keep current"
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold pr-12" 
                      value={newPass}
                      onChange={e => setNewPass(e.target.value)}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-black transition-colors"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Confirm New Password</label>
                  <div className="relative">
                    <input 
                      type={showConfirmPass ? "text" : "password"} 
                      placeholder="Leave blank to keep current"
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold pr-12" 
                      value={confirmPass}
                      onChange={e => setConfirmPass(e.target.value)}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-black transition-colors"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button 
                  disabled={adminUser.role !== 'SuperAdmin'}
                  className={`w-full py-5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-black/10 ${adminUser.role === 'SuperAdmin' ? 'bg-black text-white hover:scale-[1.02]' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                >
                  Update Credentials
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === "admins" && adminUser?.role !== 'Editor' && adminUser?.role !== 'Moderator' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <h3 className="text-xl font-black uppercase tracking-tighter italic mb-8">System Administrators</h3>
              <div className="space-y-4">
                {/* Main Admin */}
                <div className="flex items-center justify-between p-6 bg-black text-white rounded-3xl border border-gold/30 shadow-xl">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gold flex items-center justify-center border-2 border-white shadow-lg">
                      <ShieldCheck className="w-6 h-6 text-black" />
                    </div>
                    <div>
                      <p className="text-sm font-black uppercase tracking-tighter italic">Main Administrator (admin)</p>
                      <p className="text-[8px] font-black text-gold uppercase tracking-widest">
                        Super Admin • Protected
                      </p>
                    </div>
                  </div>
                  <div className="px-4 py-2 bg-gold/20 text-gold rounded-lg text-[8px] font-black uppercase tracking-widest">
                    Permanent
                  </div>
                </div>

                {/* Other Admins */}
                {(admins || []).filter(a => a.email !== 'innocentsyco@gmail.com').map(admin => (
                  <div key={admin.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100 group hover:bg-white hover:shadow-xl transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-slate-200 overflow-hidden border-2 border-white shadow-sm">
                        <img src={admin.avatar || `https://picsum.photos/seed/${admin.email}/100/100`} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-sm font-black uppercase tracking-tighter italic">{admin.name}</p>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{admin.role} • {admin.email}</p>
                        <div className="text-[8px] font-black text-gold uppercase tracking-widest mt-1">
                          Pass: {editingAdminPass === admin.id ? (
                            <div className="flex items-center gap-2 mt-1">
                              <input 
                                type="text"
                                value={newAdminPass}
                                onChange={(e) => setNewAdminPass(e.target.value)}
                                placeholder="New Password"
                                className="bg-white border border-slate-200 rounded px-2 py-0.5 text-[8px] focus:outline-none focus:border-gold w-24"
                              />
                              <button 
                                onClick={() => handleAdminPasswordChange(admin.id)}
                                className="text-emerald-500 hover:text-emerald-600"
                              >
                                Save
                              </button>
                              <button 
                                onClick={() => setEditingAdminPass(null)}
                                className="text-rose-500 hover:text-rose-600"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <span 
                              className="cursor-pointer hover:underline"
                              onClick={() => {
                                setEditingAdminPass(admin.id);
                                setNewAdminPass("");
                              }}
                            >
                              •••••••• (Click to change)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {adminUser.role === 'SuperAdmin' && (
                        <select 
                          value={admin.role || "Admin"}
                          onChange={(e) => handleUpdateAdminRole(admin.id, e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[8px] font-black uppercase tracking-widest focus:outline-none focus:border-gold"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Manager">Manager</option>
                          <option value="Editor">Editor</option>
                          <option value="Customer">Remove Admin</option>
                        </select>
                      )}
                      <div className="px-4 py-2 bg-slate-200 text-slate-600 rounded-lg text-[8px] font-black uppercase tracking-widest">
                        {admin.role}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-8">
              {adminUser.role === 'SuperAdmin' && (
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                  <h3 className="text-xl font-black uppercase tracking-tighter italic mb-8">Create New Administrator</h3>
                  <form onSubmit={handleCreateAdmin} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
                      <input name="name" required type="text" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Email Address</label>
                      <input name="email" required type="email" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Initial Password</label>
                      <div className="relative">
                        <input 
                          name="password" 
                          required 
                          type={showCreateAdminPass ? "text" : "password"} 
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold pr-12" 
                        />
                        <button 
                          type="button"
                          onClick={() => setShowCreateAdminPass(!showCreateAdminPass)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-black transition-colors"
                        >
                          {showCreateAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Assign Role</label>
                      <select name="role" className="w-full bg-slate-50 border border-slate-100 rounded-xl py-4 px-6 text-xs font-bold focus:outline-none focus:border-gold">
                        <option value="Admin">Admin</option>
                        <option value="Manager">Manager</option>
                        <option value="Editor">Editor</option>
                      </select>
                    </div>
                    <button className="w-full bg-black text-white py-5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-all shadow-xl shadow-black/10">
                      Create Administrator
                    </button>
                  </form>
                </div>
              )}

              <div className="p-8 bg-gold/5 rounded-[2.5rem] border border-gold/20">
                <p className="text-[10px] font-black text-black uppercase tracking-widest mb-4">Security & Permissions</p>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold mt-1 flex-shrink-0" />
                    <p className="text-[9px] text-slate-500 font-bold leading-relaxed">
                      Only the <span className="text-black">Super Admin (admin)</span> can create new administrators and change roles.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold mt-1 flex-shrink-0" />
                    <p className="text-[9px] text-slate-500 font-bold leading-relaxed">
                      Administrators cannot change their own credentials. All security changes must be performed by the Super Admin.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold mt-1 flex-shrink-0" />
                    <p className="text-[9px] text-slate-500 font-bold leading-relaxed">
                      Main Admin credentials: <span className="text-black">{adminUser.role === 'SuperAdmin' ? 'admin / [ENCRYPTED]' : '•••• / ••••••••'}</span>. These are the master keys to the system.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Admin Creation Success Modal */}
        <AnimatePresence>
          {showAdminSuccess && lastCreatedAdmin && (
            <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAdminSuccess(false)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-white w-full max-w-md rounded-[3rem] p-10 shadow-2xl overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gold/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-500/20">
                  <ShieldCheck className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-3xl font-black uppercase tracking-tighter text-center mb-2">Admin Added!</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mb-8">Role: {lastCreatedAdmin.role}</p>
                
                <div className="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-100 mb-8">
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Name</span>
                    <span className="text-xs font-black italic">{lastCreatedAdmin.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Email</span>
                    <span className="text-xs font-black italic">{lastCreatedAdmin.email}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Initial Password</span>
                    <span className="text-xs font-black text-gold italic">{lastCreatedAdmin.password}</span>
                  </div>
                </div>

                <div className="space-y-4 mb-10">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-black flex items-center gap-2">
                    <div className="w-1 h-1 bg-gold rounded-full" /> Responsibilities
                  </h4>
                  <p className="text-[9px] font-bold text-slate-500 leading-relaxed">
                    এই এডমিন এখন থেকে ড্যাশবোর্ড এক্সেস করতে পারবে। {lastCreatedAdmin.role === 'Admin' ? 'সে পন্য যোগ করা, অর্ডার ম্যানেজ করা এবং কাস্টমার ডিটেইলস দেখতে পারবে।' : lastCreatedAdmin.role === 'Manager' ? 'সে অর্ডার স্ট্যাটাস আপডেট এবং ইনভেন্টরি চেক করতে পারবে।' : 'সে শুধুমাত্র কন্টেন্ট এবং সেটিংস আপডেট করতে পারবে।'}
                  </p>
                </div>

                <button onClick={() => setShowAdminSuccess(false)} className="w-full bg-black text-white py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-transform shadow-xl">
                  Got it, Close
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Admin;
