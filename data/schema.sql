-- ====================================================================
-- PROJECT: SoulThread E-Commerce & Management System
-- DATABASE: Supabase PostgreSQL (Project ID: ebaspaxsfwqwnldwsyik)
-- ====================================================================

-- 1. PRODUCTS TABLE (পণ্য ও ক্যাটালগ টেবিল)
CREATE TABLE IF NOT EXISTS public.products (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT 'All',
    description TEXT,
    whybest TEXT,
    fabric TEXT,
    gsm TEXT,
    stock INTEGER DEFAULT 0,
    image TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    colors JSONB DEFAULT '[]'::jsonb,
    is_new_arrival BOOLEAN DEFAULT FALSE,
    is_magical BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ORDERS TABLE (গ্রাহকের অর্ডার ও ট্র্যাকিং টেবিল)
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_email TEXT,
    customer_phone TEXT,
    address TEXT,
    billing_address TEXT,
    location TEXT,
    total NUMERIC NOT NULL DEFAULT 0,
    payment_method TEXT,
    payment_confirmed BOOLEAN DEFAULT FALSE,
    trx_id TEXT,
    status TEXT DEFAULT 'Pending',
    items JSONB DEFAULT '[]'::jsonb,
    admin_note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ADMINS TABLE (এডমিন ও সুপার এডমিন অ্যাকাউন্ট)
CREATE TABLE IF NOT EXISTS public.admins (
    id BIGINT PRIMARY KEY,
    username TEXT,
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'Admin',
    is_first_login BOOLEAN DEFAULT TRUE,
    avatar TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. CUSTOMERS TABLE (রেজিস্টার্ড কাস্টমার অ্যাকাউন্ট)
CREATE TABLE IF NOT EXISTS public.customers (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    address TEXT,
    password TEXT NOT NULL,
    security_question TEXT,
    security_answer TEXT,
    role TEXT DEFAULT 'Customer',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. INVOICES TABLE (অর্ডার মেমো ও ইনভয়েস রসিদ)
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    customer_email TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    total NUMERIC DEFAULT 0,
    items JSONB DEFAULT '[]'::jsonb,
    is_read_by_customer BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SETTINGS TABLE (ওয়েবসাইটের সকল কনফিগারেশন, ব্র্যান্ডিং ও সোশ্যাল লিংক)
CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) & FULL PERMISSIONS
-- ====================================================================
ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings DISABLE ROW LEVEL SECURITY;

GRANT ALL ON public.products TO anon, authenticated, service_role;
GRANT ALL ON public.orders TO anon, authenticated, service_role;
GRANT ALL ON public.admins TO anon, authenticated, service_role;
GRANT ALL ON public.customers TO anon, authenticated, service_role;
GRANT ALL ON public.invoices TO anon, authenticated, service_role;
GRANT ALL ON public.settings TO anon, authenticated, service_role;

-- ====================================================================
-- REALTIME ENABLEMENT (সুপাবেস রিয়েল-টাইম পাবলিকেশন চালু করার নির্দেশ)
-- ====================================================================
-- এটি সুপাবেস টেবিলে Realtime এনাবল করে দেয়
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        CREATE PUBLICATION supabase_realtime;
    END IF;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admins;
ALTER PUBLICATION supabase_realtime ADD TABLE public.customers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.invoices;
ALTER PUBLICATION supabase_realtime ADD TABLE public.settings;

-- Set Replica Identity for Realtime tracking
ALTER TABLE public.products REPLICA IDENTITY FULL;
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.admins REPLICA IDENTITY FULL;
ALTER TABLE public.customers REPLICA IDENTITY FULL;
ALTER TABLE public.invoices REPLICA IDENTITY FULL;
ALTER TABLE public.settings REPLICA IDENTITY FULL;

-- Reload Schema Cache
NOTIFY pgrst, 'reload schema';
