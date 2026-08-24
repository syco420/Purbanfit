import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import fs from "fs/promises";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, "data");

// Supabase Configuration from Environment or Defaults provided by user
const SUPABASE_URL = process.env.SUPABASE_URL || "https://ebaspaxsfwqwnldwsyik.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImViYXNwYXhzZndxd25sZHdzeWlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc1OTkwNjgsImV4cCI6MjEwMzE3NTA2OH0.GND1_EAtUQ6prYweJq5PetixN_PbFmalq1HUprviXI4";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  }
});

console.log(`[Supabase] Initialized client for project: ebaspaxsfwqwnldwsyik (syco420's Project)`);

// Helper to read/write JSON files
async function readData(filename: string) {
  try {
    const filePath = path.join(DATA_DIR, filename);
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

async function writeData(filename: string, data: any) {
  const filePath = path.join(DATA_DIR, filename);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
}

// ----------------------------------------------------
// Unified Database Layer with Supabase & Local Sync
// ----------------------------------------------------

export const db = {
  // PRODUCTS
  async getProducts() {
    try {
      const { data, error } = await supabase.from('products').select('*').order('id', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        // Cache to local
        await writeData("products.json", data);
        return data;
      }
    } catch (e) {
      console.warn("[Supabase] Products fetch fallback to local:", (e as any)?.message);
    }
    return await readData("products.json");
  },

  async saveProduct(product: any) {
    // 1. Save local
    const products = await readData("products.json");
    const existingIndex = products.findIndex((p: any) => String(p.id) === String(product.id));
    if (existingIndex !== -1) {
      products[existingIndex] = { ...products[existingIndex], ...product };
    } else {
      products.unshift(product);
    }
    await writeData("products.json", products);

    // 2. Save Supabase
    try {
      await supabase.from('products').upsert(product);
    } catch (e) {
      console.warn("[Supabase] Failed to upsert product to Supabase:", (e as any)?.message);
    }
    return product;
  },

  async deleteProduct(id: string | number) {
    const products = await readData("products.json");
    const filtered = products.filter((p: any) => String(p.id) !== String(id));
    await writeData("products.json", filtered);

    try {
      await supabase.from('products').delete().eq('id', id);
    } catch (e) {
      console.warn("[Supabase] Failed to delete product from Supabase:", (e as any)?.message);
    }
    return true;
  },

  // ORDERS
  async getOrders() {
    try {
      const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        await writeData("orders.json", data);
        return data;
      }
    } catch (e) {
      console.warn("[Supabase] Orders fetch fallback to local:", (e as any)?.message);
    }
    return await readData("orders.json");
  },

  async saveOrder(order: any) {
    const orders = await readData("orders.json");
    const existingIndex = orders.findIndex((o: any) => String(o.id) === String(order.id));
    if (existingIndex !== -1) {
      orders[existingIndex] = { ...orders[existingIndex], ...order };
    } else {
      orders.unshift(order);
    }
    await writeData("orders.json", orders);

    try {
      await supabase.from('orders').upsert(order);
    } catch (e) {
      console.warn("[Supabase] Failed to upsert order to Supabase:", (e as any)?.message);
    }
    return order;
  },

  async updateOrder(id: string | number, updates: any) {
    const orders = await readData("orders.json");
    const orderIndex = orders.findIndex((o: any) => String(o.id) === String(id));
    if (orderIndex !== -1) {
      orders[orderIndex] = { ...orders[orderIndex], ...updates };
      await writeData("orders.json", orders);
    }

    try {
      await supabase.from('orders').update(updates).eq('id', id);
    } catch (e) {
      console.warn("[Supabase] Failed to update order in Supabase:", (e as any)?.message);
    }
    return orderIndex !== -1 ? orders[orderIndex] : null;
  },

  async deleteOrder(id: string | number) {
    const orders = await readData("orders.json");
    const filtered = orders.filter((o: any) => String(o.id) !== String(id));
    await writeData("orders.json", filtered);

    try {
      await supabase.from('orders').delete().eq('id', id);
    } catch (e) {
      console.warn("[Supabase] Failed to delete order from Supabase:", (e as any)?.message);
    }
    return true;
  },

  // CUSTOMERS
  async getCustomers() {
    try {
      const { data, error } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        await writeData("customers.json", data);
        return data;
      }
    } catch (e) {
      console.warn("[Supabase] Customers fetch fallback to local:", (e as any)?.message);
    }
    return await readData("customers.json");
  },

  async saveCustomer(customer: any) {
    const customers = await readData("customers.json");
    const existingIndex = customers.findIndex((c: any) => c.email?.toLowerCase() === customer.email?.toLowerCase());
    if (existingIndex !== -1) {
      customers[existingIndex] = { ...customers[existingIndex], ...customer };
    } else {
      customers.push(customer);
    }
    await writeData("customers.json", customers);

    try {
      await supabase.from('customers').upsert(customer);
    } catch (e) {
      console.warn("[Supabase] Failed to save customer to Supabase:", (e as any)?.message);
    }
    return customer;
  },

  async deleteCustomer(id: string | number) {
    const customers = await readData("customers.json");
    const filtered = customers.filter((c: any) => String(c.id) !== String(id));
    await writeData("customers.json", filtered);

    try {
      await supabase.from('customers').delete().eq('id', id);
    } catch (e) {
      console.warn("[Supabase] Failed to delete customer from Supabase:", (e as any)?.message);
    }
    return true;
  },

  // ADMINS
  async getAdmins() {
    try {
      const { data, error } = await supabase.from('admins').select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        await writeData("admins.json", data);
        return data;
      }
    } catch (e) {
      console.warn("[Supabase] Admins fetch fallback to local:", (e as any)?.message);
    }
    return await readData("admins.json");
  },

  async saveAdmin(admin: any) {
    const admins = await readData("admins.json");
    const existingIndex = admins.findIndex((a: any) => a.email?.toLowerCase() === admin.email?.toLowerCase());
    if (existingIndex !== -1) {
      admins[existingIndex] = { ...admins[existingIndex], ...admin };
    } else {
      admins.push(admin);
    }
    await writeData("admins.json", admins);

    try {
      await supabase.from('admins').upsert(admin);
    } catch (e) {
      console.warn("[Supabase] Failed to save admin to Supabase:", (e as any)?.message);
    }
    return admin;
  },

  // SETTINGS
  async getSettings() {
    try {
      const { data, error } = await supabase.from('settings').select('*');
      if (!error && Array.isArray(data) && data.length > 0) {
        const settingsMap: Record<string, string> = {};
        data.forEach((row: any) => {
          if (row.key) settingsMap[row.key] = row.value;
        });
        if (Object.keys(settingsMap).length > 0) {
          await writeData("settings.json", settingsMap);
          return settingsMap;
        }
      }
    } catch (e) {
      console.warn("[Supabase] Settings fetch fallback to local:", (e as any)?.message);
    }
    return await readData("settings.json");
  },

  async saveSettings(settingsObj: Record<string, string>) {
    await writeData("settings.json", settingsObj);

    try {
      const rows = Object.entries(settingsObj).map(([key, value]) => ({ key, value: String(value ?? "") }));
      await supabase.from('settings').upsert(rows, { onConflict: 'key' });
    } catch (e) {
      console.warn("[Supabase] Failed to save settings to Supabase:", (e as any)?.message);
    }
    return settingsObj;
  },

  // INVOICES
  async getInvoices() {
    try {
      const { data, error } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        await writeData("invoices.json", data);
        return data;
      }
    } catch (e) {
      console.warn("[Supabase] Invoices fetch fallback to local:", (e as any)?.message);
    }
    return await readData("invoices.json");
  },

  async saveInvoice(invoice: any) {
    const invoices = await readData("invoices.json");
    const existingIndex = invoices.findIndex((inv: any) => String(inv.id) === String(invoice.id) || String(inv.orderId) === String(invoice.orderId));
    if (existingIndex !== -1) {
      invoices[existingIndex] = { ...invoices[existingIndex], ...invoice };
    } else {
      invoices.unshift(invoice);
    }
    await writeData("invoices.json", invoices);

    try {
      await supabase.from('invoices').upsert(invoice);
    } catch (e) {
      console.warn("[Supabase] Failed to save invoice to Supabase:", (e as any)?.message);
    }
    return invoice;
  },

  async deleteInvoice(id: string | number) {
    const invoices = await readData("invoices.json");
    const filtered = invoices.filter((inv: any) => String(inv.id) !== String(id));
    await writeData("invoices.json", filtered);

    try {
      await supabase.from('invoices').delete().eq('id', id);
    } catch (e) {
      console.warn("[Supabase] Failed to delete invoice from Supabase:", (e as any)?.message);
    }
    return true;
  },

  // Bulk Sync to Supabase
  async syncAllToSupabase() {
    const results: Record<string, any> = {};
    try {
      const products = await readData("products.json");
      if (products.length > 0) {
        const { error } = await supabase.from('products').upsert(products);
        results.products = error ? `Error: ${error.message}` : `Synced ${products.length} items`;
      }
    } catch (e: any) {
      results.products = e.message;
    }

    try {
      const orders = await readData("orders.json");
      if (orders.length > 0) {
        const { error } = await supabase.from('orders').upsert(orders);
        results.orders = error ? `Error: ${error.message}` : `Synced ${orders.length} items`;
      }
    } catch (e: any) {
      results.orders = e.message;
    }

    try {
      const admins = await readData("admins.json");
      if (admins.length > 0) {
        const { error } = await supabase.from('admins').upsert(admins);
        results.admins = error ? `Error: ${error.message}` : `Synced ${admins.length} items`;
      }
    } catch (e: any) {
      results.admins = e.message;
    }

    try {
      const customers = await readData("customers.json");
      if (customers.length > 0) {
        const { error } = await supabase.from('customers').upsert(customers);
        results.customers = error ? `Error: ${error.message}` : `Synced ${customers.length} items`;
      }
    } catch (e: any) {
      results.customers = e.message;
    }

    try {
      const settings = await readData("settings.json");
      if (settings && Object.keys(settings).length > 0) {
        const rows = Object.entries(settings).map(([key, value]) => ({ key, value: String(value ?? "") }));
        const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' });
        results.settings = error ? `Error: ${error.message}` : `Synced ${rows.length} settings`;
      }
    } catch (e: any) {
      results.settings = e.message;
    }

    return results;
  }
};

async function seedDatabase() {
  console.log("Starting local database seeding check...");
  try {
    // Seed Admins
    const admins = await readData("admins.json");
    const superAdminEmail = "innocentsyco@gmail.com";
    const superAdminPass = "1211794235";
    const hashed = bcrypt.hashSync(superAdminPass, 10);

    const existingAdmin = admins.find((a: any) => a.email.toLowerCase() === superAdminEmail.toLowerCase());

    if (!existingAdmin) {
      console.log("Seeding super admin to local storage...");
      admins.push({
        id: Date.now(),
        username: 'admin',
        email: superAdminEmail.toLowerCase(),
        password: hashed,
        role: 'SuperAdmin',
        isFirstLogin: true,
        created_at: new Date().toISOString()
      });
      await writeData("admins.json", admins);
      console.log("Super admin seeded successfully.");
    } else {
      // Ensure existing admin has SuperAdmin role and correct email casing
      let modified = false;
      const adminIndex = admins.findIndex((a: any) => a.email.toLowerCase() === superAdminEmail.toLowerCase());
      if (admins[adminIndex].role !== 'SuperAdmin') {
        admins[adminIndex].role = 'SuperAdmin';
        modified = true;
      }
      if (admins[adminIndex].isFirstLogin === undefined) {
        admins[adminIndex].isFirstLogin = true;
        modified = true;
      }
      if (modified) {
        await writeData("admins.json", admins);
        console.log("Super admin updated.");
      }
    }

    // Migration logic: If users.json exists, split it into admins and customers
    const users = await readData("users.json");
    if (users.length > 0) {
      console.log("Migrating users.json to separate files...");
      const customers = users.filter((u: any) => u.role === 'Customer');
      const otherAdmins = users.filter((u: any) => u.role !== 'Customer');
      
      const existingCustomers = await readData("customers.json");
      const existingAdmins = await readData("admins.json");
      
      // Merge if not already present
      for (const c of customers) {
        if (!existingCustomers.find((ec: any) => ec.email === c.email)) {
          existingCustomers.push(c);
        }
      }
      for (const a of otherAdmins) {
        if (!existingAdmins.find((ea: any) => ea.email === a.email)) {
          existingAdmins.push(a);
        }
      }
      
      await writeData("customers.json", existingCustomers);
      await writeData("admins.json", existingAdmins);
      
      // Clear users.json or rename it
      await fs.unlink(path.join(DATA_DIR, "users.json")).catch(() => {});
      console.log("Migration complete.");
    }

    // Seed settings if missing
    const settings = await readData("settings.json");
    if (!settings || Object.keys(settings).length === 0) {
      console.log("Seeding default settings to local storage...");
      const defaultSettings = {
        site_name: 'SoulThread',
        site_tagline: 'Wear Your Soul',
        site_logo: '',
        hero_text: 'Wear Your Soul',
        hero_subtext: 'Premium Soul T-Shirts',
        curated_title: 'Curated Apparel',
        magical_title: 'Magical Screen',
        banner_slider_enabled: 'true',
        banner_image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1920&q=80',
        banner_images: '[]',
        bkash_number: '01XXXXXXXXX',
        nagad_number: '01XXXXXXXXX',
        upay_number: '01XXXXXXXXX',
        facebook_link: 'https://facebook.com',
        facebook_logo: '',
        instagram_link: 'https://instagram.com',
        instagram_logo: '',
        tiktok_link: 'https://tiktok.com',
        tiktok_logo: '',
        whatsapp_number: '',
        youtube_link: '',
        footer_about: 'Wear Your Soul. Crafting the future of premium streetwear with a touch of elegance and quality.',
        copyright_text: '',
        contact_email: 'support@soulthread.com',
        contact_phone: '01XXXXXXXXX',
        contact_address: 'Dhaka, Bangladesh'
      };
      await writeData("settings.json", defaultSettings);
    }

    // Seed products if missing
    const products = await readData("products.json");
    if (!products || products.length === 0) {
      console.log("Seeding sample products to local storage...");
      const sampleProducts = [
        {
          id: 1,
          name: "Midnight Oversized Tee",
          price: 1250,
          category: "Oversized",
          description: "Our signature heavyweight oversized tee. Dropped shoulders and a structured fit.",
          whybest: "Double-combed organic cotton provides a unique matte finish and durability.",
          fabric: "100% Organic Cotton",
          gsm: "240",
          stock: 50,
          image: "https://picsum.photos/seed/tee1/800/1000",
          images: ["https://picsum.photos/seed/tee1/800/1000"],
          colors: ["Black", "Navy", "Grey"],
          is_new_arrival: true,
          is_magical: true,
          created_at: new Date().toISOString()
        },
        {
          id: 2,
          name: "Essential Pique Polo",
          price: 1850,
          category: "Polo",
          description: "A refined classic. Breathable pique knit with a tailored fit.",
          whybest: "Special softening agent keeps the collar crisp yet soft against the skin.",
          fabric: "Pique Cotton Blend",
          gsm: "220",
          stock: 35,
          image: "https://picsum.photos/seed/polo1/800/1000",
          images: ["https://picsum.photos/seed/polo1/800/1000"],
          colors: ["White", "Navy", "Red"],
          is_new_arrival: false,
          is_magical: false,
          created_at: new Date().toISOString()
        },
        {
          id: 3,
          name: "Cyberpunk Graphic Tee",
          price: 1450,
          category: "Graphic",
          description: "High-definition screen print featuring original SoulThread artwork.",
          whybest: "High-density ink that won't crack even after 50 washes.",
          fabric: "Premium Combed Cotton",
          gsm: "200",
          stock: 25,
          image: "https://picsum.photos/seed/graphic1/800/1000",
          images: ["https://picsum.photos/seed/graphic1/800/1000"],
          colors: ["Black", "White"],
          is_new_arrival: true,
          is_magical: false,
          created_at: new Date().toISOString()
        },
        {
          id: 4,
          name: "Desert Sand Essential",
          price: 950,
          category: "Essential",
          description: "The perfect base layer. Ultra-soft Supima cotton.",
          whybest: "Supima cotton is 35% stronger and 45% softer than regular cotton.",
          fabric: "Supima Cotton",
          gsm: "180",
          stock: 100,
          image: "https://picsum.photos/seed/tee2/800/1000",
          images: ["https://picsum.photos/seed/tee2/800/1000"],
          colors: ["Beige", "Grey", "Black"],
          is_new_arrival: false,
          is_magical: false,
          created_at: new Date().toISOString()
        }
      ];
      await writeData("products.json", sampleProducts);
    }

    console.log("Local database seeding check completed.");
    
    // Automatically attempt initial sync to Supabase in background
    db.syncAllToSupabase().then((res) => {
      console.log("[Supabase] Initial background sync results:", JSON.stringify(res));
    }).catch(err => {
      console.warn("[Supabase] Initial background sync notice:", err.message);
    });
  } catch (error) {
    console.error("Local seeding process failed:", error);
  }
}

async function startServer() {
  console.log("Starting server initialization...");
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });
  const PORT = 3000;

  // Initialize Database
  await seedDatabase();

  // WebSocket broadcast function
  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  app.use(express.json({ limit: '50mb' }));

  // API routes Cache-Control
  app.use("/api", (req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    next();
  });

  app.get("/api/health", async (req, res) => {
    res.json({ 
      status: "ok", 
      storage: "supabase",
      project: "syco420's Project",
      supabase_url: SUPABASE_URL
    });
  });

  // --- Supabase Status & Sync Endpoints ---
  app.get("/api/supabase/status", async (req, res) => {
    try {
      // Test querying Supabase
      const { data: prodData, error: prodErr } = await supabase.from('products').select('id', { count: 'exact', head: true });
      const { data: orderData, error: orderErr } = await supabase.from('orders').select('id', { count: 'exact', head: true });
      const { data: custData, error: custErr } = await supabase.from('customers').select('id', { count: 'exact', head: true });
      const { data: settData, error: settErr } = await supabase.from('settings').select('key', { count: 'exact', head: true });

      const isConnected = !prodErr || prodErr.code !== 'PGRST301';

      res.json({
        connected: isConnected,
        projectName: "syco420's Project",
        projectId: "ebaspaxsfwqwnldwsyik",
        supabaseUrl: SUPABASE_URL,
        timestamp: new Date().toISOString(),
        tables: {
          products: { status: prodErr ? prodErr.message : "ready" },
          orders: { status: orderErr ? orderErr.message : "ready" },
          customers: { status: custErr ? custErr.message : "ready" },
          settings: { status: settErr ? settErr.message : "ready" }
        }
      });
    } catch (e: any) {
      res.json({
        connected: false,
        projectName: "syco420's Project",
        projectId: "ebaspaxsfwqwnldwsyik",
        supabaseUrl: SUPABASE_URL,
        error: e.message
      });
    }
  });

  app.post("/api/supabase/sync", async (req, res) => {
    try {
      const results = await db.syncAllToSupabase();
      res.json({ success: true, message: "Sync operation completed", results });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- API Routes ---

  app.get("/api/users/by-email/:email", async (req, res) => {
    try {
      const email = String(req.params.email).toLowerCase();
      const customers = await db.getCustomers();
      const user = customers.find((u: any) => u.email?.toLowerCase() === email);

      if (user) {
        const orders = await db.getOrders();
        const userOrders = orders.filter((o: any) => o.customer_email?.toLowerCase() === user.email?.toLowerCase());
        
        const { password: _, security_question, security_answer, ...rest } = user;
        const userWithoutPassword = {
          ...rest,
          securityQuestion: security_question,
          orders: userOrders || []
        };
        res.json({ success: true, user: userWithoutPassword });
      } else {
        res.status(404).json({ success: false, message: "User not found" });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // User Auth & Management
  app.post("/api/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const lowerEmail = String(email).toLowerCase();
      const customers = await db.getCustomers();
      const user = customers.find((u: any) => u.email?.toLowerCase() === lowerEmail);

      if (user && bcrypt.compareSync(password, user.password)) {
        const orders = await db.getOrders();
        const userOrders = orders.filter((o: any) => o.customer_email?.toLowerCase() === user.email?.toLowerCase());
        const { password: _, security_question, security_answer, ...rest } = user;
        const userWithoutPassword = {
          ...rest,
          securityQuestion: security_question,
          orders: userOrders || []
        };
        res.json({ success: true, user: userWithoutPassword });
      } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.post("/api/register", async (req, res) => {
    const { name, email, phone, address, password, securityQuestion, securityAnswer, role } = req.body;
    const lowerEmail = String(email).toLowerCase();
    
    try {
      const isCustomer = !role || role === 'Customer';
      
      const existingCustomers = await db.getCustomers();
      const existingAdmins = await db.getAdmins();
      const allUsers = [...existingCustomers, ...existingAdmins];

      const existingUserByEmail = allUsers.find((u: any) => u.email?.toLowerCase() === lowerEmail);
      const existingUserByPhone = allUsers.find((u: any) => u.phone === phone);
      
      if (existingUserByEmail || existingUserByPhone) {
        return res.status(400).json({ 
          success: false, 
          message: "Sir, an account with this email or phone number already exists. Please use a different email or number to create a new account." 
        });
      }

      const hashedPassword = bcrypt.hashSync(password, 10);
      
      const newUser = {
        id: Date.now(),
        name,
        email: lowerEmail,
        phone,
        address,
        password: hashedPassword,
        security_question: securityQuestion,
        security_answer: securityAnswer,
        role: role || 'Customer',
        created_at: new Date().toISOString()
      };
      
      if (isCustomer) {
        await db.saveCustomer(newUser);
      } else {
        await db.saveAdmin(newUser);
      }
      
      const { password: _, security_question, security_answer, ...rest } = newUser;
      const userWithoutPassword = {
        ...rest,
        securityQuestion: security_question,
        orders: []
      };
      res.json({ success: true, user: userWithoutPassword });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.get("/api/users/check-duplicate", async (req, res) => {
    try {
      const { email, phone } = req.query;
      const customers = await db.getCustomers();
      const admins = await db.getAdmins();
      
      const allUsers = [...customers, ...admins];
      const lowerEmail = email ? String(email).toLowerCase() : null;
      
      const existingUser = allUsers.find((u: any) => 
        (lowerEmail && u.email?.toLowerCase() === lowerEmail) || 
        (phone && u.phone === phone)
      );
      
      if (existingUser) {
        return res.json({ exists: true });
      }
      res.json({ exists: false });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/users", async (req, res) => {
    const customers = await db.getCustomers();
    const safeUsers = customers.map(({ password, ...u }: any) => u);
    res.json(safeUsers);
  });

  app.get("/api/customers", async (req, res) => {
    try {
      const customers = await db.getCustomers();
      const orders = await db.getOrders();
      
      const registeredEmails = new Set(customers.map((u: any) => String(u.email).toLowerCase()));
      
      const guestCustomers: any[] = [];
      const guestEmails = new Set<string>();
      
      orders.forEach((order: any) => {
        const email = String(order.customer_email || "").toLowerCase();
        if (email && !registeredEmails.has(email) && !guestEmails.has(email)) {
          guestEmails.add(email);
          guestCustomers.push({
            id: `guest-${order.id}`,
            name: order.customer_name,
            email: order.customer_email,
            phone: order.customer_phone,
            address: order.address || order.shipping_address,
            role: 'Guest',
            created_at: order.created_at
          });
        }
      });

      const allCustomers = [...customers, ...guestCustomers];
      
      const customersWithStats = allCustomers.map(({ password, ...u }: any) => {
        const userOrders = orders.filter((o: any) => 
          String(o.customer_email).toLowerCase() === String(u.email).toLowerCase()
        );
        const totalSpent = userOrders
          .filter((o: any) => o.status === 'Approved' || o.status === 'Delivered')
          .reduce((sum: number, o: any) => sum + parseFloat(String(o.total || 0)), 0);
        
        return { 
          ...u, 
          orders: userOrders,
          orderCount: userOrders.length,
          totalSpent: totalSpent
        };
      });

      res.json(customersWithStats);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/customers/:id", async (req, res) => {
    try {
      const id = String(req.params.id);
      
      if (id.startsWith("guest-")) {
        return res.json({ success: true, message: "Guest customer record removed from view" });
      }

      await db.deleteCustomer(id);
      res.json({ success: true, message: "Customer deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/invoices", async (req, res) => {
    try {
      const invoices = await db.getInvoices();
      res.json(invoices);
    } catch (err: any) {
      res.json([]);
    }
  });

  app.post("/api/invoices", async (req, res) => {
    try {
      const invoice = req.body;
      const formatted = {
        ...invoice,
        id: invoice.id || `INV-${Date.now()}`,
        createdAt: invoice.createdAt || new Date().toISOString()
      };
      await db.saveInvoice(formatted);
      res.json({ success: true, invoice: formatted });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/invoices/:id", async (req, res) => {
    try {
      await db.deleteInvoice(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/invoices/customer/:email", async (req, res) => {
    try {
      const invoices = await db.getInvoices();
      const customerInvoices = invoices.filter((inv: any) => inv.customerEmail === req.params.email || inv.customer_email === req.params.email);
      res.json(customerInvoices);
    } catch (err: any) {
      res.json([]);
    }
  });

  app.patch("/api/invoices/:id/read", async (req, res) => {
    try {
      const invoices = await db.getInvoices();
      const invoice = invoices.find((inv: any) => String(inv.id) === String(req.params.id));
      if (invoice) {
        invoice.isReadByCustomer = true;
        await db.saveInvoice(invoice);
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Invoice not found" });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/admins", async (req, res) => {
    const admins = await db.getAdmins();
    const safeAdmins = admins.map(({ password, ...a }: any) => a);
    res.json(safeAdmins);
  });

  app.patch("/api/admins/:id/role", async (req, res) => {
    const { role } = req.body;
    const admins = await db.getAdmins();
    const admin = admins.find((u: any) => String(u.id) === String(req.params.id));
    
    if (admin) {
      admin.role = role;
      await db.saveAdmin(admin);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Admin not found" });
    }
  });

  app.patch("/api/users/:id/role", async (req, res) => {
    const { role } = req.body;
    const customers = await db.getCustomers();
    const customer = customers.find((u: any) => String(u.id) === String(req.params.id));
    
    if (customer) {
      customer.role = role;
      await db.saveCustomer(customer);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  // Admin Auth
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const admins = await db.getAdmins();
      const identifier = String(email).toLowerCase();

      const admin = admins.find((u: any) => 
        (u.email?.toLowerCase() === identifier || u.username?.toLowerCase() === identifier) && 
        u.role !== 'Customer'
      );

      if (admin && bcrypt.compareSync(password, admin.password)) {
        const isFirstLogin = admin.isFirstLogin !== false;
        
        if (isFirstLogin) {
          admin.isFirstLogin = false;
          await db.saveAdmin(admin);
        }

        res.json({ 
          success: true, 
          admin: { 
            id: admin.id, 
            username: admin.username || admin.name, 
            email: admin.email, 
            role: admin.role,
            isFirstLogin: isFirstLogin
          } 
        });
      } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.post("/api/admin/change-password", async (req, res) => {
    const { username, currentPassword, newPassword, newUsername, targetUserId } = req.body;
    const admins = await db.getAdmins();
    
    const admin = admins.find((u: any) => (u.username === username || u.email === username) && u.role !== 'Customer');
    if (!admin || !bcrypt.compareSync(currentPassword, admin.password)) {
      return res.status(401).json({ error: "Invalid current password" });
    }

    if (targetUserId) {
      if (admin.role !== 'SuperAdmin') return res.status(403).json({ error: "Unauthorized" });
      const targetAdmin = admins.find((u: any) => String(u.id) === String(targetUserId));
      if (targetAdmin) {
        targetAdmin.password = bcrypt.hashSync(newPassword, 10);
        await db.saveAdmin(targetAdmin);
        return res.json({ success: true });
      }
    } else {
      if (newPassword) admin.password = bcrypt.hashSync(newPassword, 10);
      if (newUsername && admin.role === 'SuperAdmin') admin.username = newUsername;
      
      await db.saveAdmin(admin);
      return res.json({ success: true });
    }

    res.status(400).json({ error: "Invalid request" });
  });

  // Products
  app.get("/api/products", async (req, res) => {
    const products = await db.getProducts();
    res.json(products);
  });

  app.post("/api/products", async (req, res) => {
    try {
      const { whyBest, whybest, ...rest } = req.body;
      const newProduct = {
        ...rest,
        id: Date.now(),
        whybest: whybest || whyBest,
        created_at: new Date().toISOString()
      };
      await db.saveProduct(newProduct);
      broadcast({ type: 'PRODUCTS_UPDATED' });
      res.json({ id: newProduct.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.patch("/api/products/:id", async (req, res) => {
    try {
      const products = await db.getProducts();
      const { whyBest, whybest, ...rest } = req.body;
      const index = products.findIndex((p: any) => String(p.id) === String(req.params.id));
      if (index !== -1) {
        const updated = { ...products[index], ...rest, whybest: whybest || whyBest };
        await db.saveProduct(updated);
        broadcast({ type: 'PRODUCTS_UPDATED' });
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Product not found" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      await db.deleteProduct(req.params.id);
      broadcast({ type: 'PRODUCTS_UPDATED' });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Orders
  app.get("/api/orders", async (req, res) => {
    const orders = await db.getOrders();
    res.json(orders);
  });

  app.get("/api/orders/check-duplicate", async (req, res) => {
    try {
      const { email, phone } = req.query;
      const orders = await db.getOrders();
      
      const normalizedEmail = email ? String(email).toLowerCase().trim() : null;
      const normalizedPhone = phone ? String(phone).trim() : null;

      const exactMatch = orders.find((o: any) => 
        (o.customer_email && o.customer_email.toLowerCase() === normalizedEmail) && 
        (o.customer_phone === normalizedPhone)
      );

      if (exactMatch) {
        return res.json({ status: "duplicate" });
      }

      const phoneMatch = orders.find((o: any) => o.customer_phone === normalizedPhone);
      if (phoneMatch) {
        return res.json({ status: "phone_match" });
      }

      res.json({ status: "none" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const { 
        id, customer_name, customer_email, customer_phone, 
        address, billingAddress, billing_address, 
        location, total, paymentMethod, payment_method, items 
      } = req.body;

      const newOrder = {
        id: id || Date.now(),
        customer_name,
        customer_email: customer_email ? String(customer_email).toLowerCase() : null,
        customer_phone,
        address,
        billing_address: billingAddress || billing_address,
        location,
        total: parseFloat(String(total || 0)),
        payment_method: paymentMethod || payment_method,
        items,
        status: "Pending",
        created_at: new Date().toISOString()
      };

      await db.saveOrder(newOrder);
      broadcast({ type: 'ORDERS_UPDATED' });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/orders/:id/status", async (req, res) => {
    try {
      const { status, admin_note } = req.body;
      const orders = await db.getOrders();
      const order = orders.find((o: any) => String(o.id) === String(req.params.id));
      
      if (order) {
        const oldStatus = order.status;
        const updates: any = {};
        if (status) updates.status = status;
        if (admin_note !== undefined) updates.admin_note = admin_note;
        
        if (status && (status === 'Approved' || status === 'Delivered') && (oldStatus !== 'Approved' && oldStatus !== 'Delivered')) {
          const products = await db.getProducts();
          for (const item of (order.items || [])) {
            const product = products.find((p: any) => String(p.id) === String(item.id));
            if (product) {
              const currentStock = parseInt(String(product.stock || 0));
              const quantity = parseInt(String(item.quantity || 1));
              product.stock = Math.max(0, currentStock - quantity);
              await db.saveProduct(product);
            }
          }
          broadcast({ type: 'PRODUCTS_UPDATED' });
        }

        await db.updateOrder(req.params.id, updates);
        broadcast({ type: 'ORDERS_UPDATED', orderId: req.params.id, status });
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Order not found" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/orders/:id/confirm-payment", async (req, res) => {
    try {
      const { confirmed } = req.body;
      await db.updateOrder(req.params.id, { payment_confirmed: confirmed });
      broadcast({ type: 'ORDERS_UPDATED', orderId: req.params.id });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/orders/:id/trx", async (req, res) => {
    try {
      const { trxId, trx_id } = req.body;
      const finalTrxId = trxId || trx_id;
      await db.updateOrder(req.params.id, { trx_id: finalTrxId });
      broadcast({ type: 'ORDERS_UPDATED', orderId: req.params.id });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/orders/:id", async (req, res) => {
    try {
      await db.deleteOrder(req.params.id);
      broadcast({ type: 'ORDERS_UPDATED' });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Stats
  app.get("/api/stats", async (req, res) => {
    try {
      const orders = await db.getOrders();
      const products = await db.getProducts();
      
      const allOrders = orders || [];
      const allProducts = products || [];

      const approvedOrders = allOrders.filter((o: any) => o.status === 'Approved' || o.status === 'Delivered');
      const totalSales = approvedOrders.reduce((sum: number, o: any) => sum + parseFloat(String(o.total || 0)), 0);
      const totalStock = allProducts.reduce((sum: number, p: any) => sum + parseInt(String(p.stock || 0)), 0);

      const categoryStats = allProducts.reduce((acc: any[], p: any) => {
        const existing = acc.find(c => c.category === p.category);
        if (existing) {
          existing.count++;
          existing.stock += parseInt(String(p.stock || 0));
        } else {
          acc.push({ category: p.category, count: 1, stock: parseInt(String(p.stock || 0)) });
        }
        return acc;
      }, []);

      const lowStockProducts = allProducts.filter((p: any) => parseInt(String(p.stock || 0)) < 10);
      const highStockProducts = allProducts.filter((p: any) => parseInt(String(p.stock || 0)) >= 50);

      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
      }).reverse();

      const dailySales = last7Days.map(day => {
        const dayTotal = allOrders
          .filter((o: any) => o.created_at?.startsWith(day) && (o.status === 'Approved' || o.status === 'Delivered'))
          .reduce((sum: number, o: any) => sum + parseFloat(String(o.total || 0)), 0);
        return { day: new Date(day).toLocaleDateString('en-US', { weekday: 'short' }), total: dayTotal };
      });

      const productSales: Record<string, { quantity: number, total: number }> = {};
      allOrders.forEach((o: any) => {
        if (o.status === 'Approved' || o.status === 'Delivered') {
          o.items?.forEach((item: any) => {
            if (!productSales[item.name]) productSales[item.name] = { quantity: 0, total: 0 };
            const qty = parseInt(String(item.quantity || 1));
            const price = parseFloat(String(item.price || 0));
            productSales[item.name].quantity += qty;
            productSales[item.name].total += (price * qty);
          });
        }
      });

      const topProducts = Object.entries(productSales)
        .map(([name, stats]) => ({ name, ...stats }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      const leastProducts = Object.entries(productSales)
        .map(([name, stats]) => ({ name, ...stats }))
        .sort((a, b) => a.total - b.total)
        .slice(0, 5);

      res.json({
        totalSales,
        totalOrders: allOrders.length,
        totalProducts: allProducts.length,
        totalStock,
        categoryStats,
        lowStockProducts,
        highStockProducts,
        dailySales,
        monthlySales: [{ month: new Date().toLocaleString('default', { month: 'short' }), total: totalSales }],
        yearlySales: [{ year: new Date().getFullYear().toString(), total: totalSales }],
        topProducts,
        leastProducts,
        trend: {
          current: totalSales,
          previous: totalSales * 0.9,
          percent: 10
        }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Settings
  app.get("/api/settings", async (req, res) => {
    const settings = await db.getSettings();
    res.json(settings);
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const newSettings = req.body;
      await db.saveSettings(newSettings);
      broadcast({ type: 'SETTINGS_UPDATED', settings: newSettings });
      res.json({ success: true, settings: newSettings });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
