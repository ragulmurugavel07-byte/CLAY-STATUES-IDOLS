/*
# Clay Statues & Idols — core e-commerce schema

1. New Tables
- `categories` — product categories with slug, name, description, ordering.
- `products` — catalog items: name, slug, description, category, price, discount price,
  stock, size, weight, material, image URLs, featured/new/best-seller/festival flags.
- `reviews` — product reviews from signed-in users, rating 1-5, approval flag.
- `coupons` — discount coupons: code, percent or flat discount, min order value, active flag.
- `orders` — customer orders: order number, totals, shipping address, payment method,
  payment status, fulfillment status, user id (nullable for guest checkout).
- `order_items` — line items referencing orders, with product snapshot fields.
- `contact_messages` — contact-us form submissions.
- `custom_orders` — custom statue order requests.
- `product_notifications` — out-of-stock notification requests.
- `newsletter_subscribers` — homepage newsletter emails.

2. Security
- RLS enabled on every table.
- Public catalog (categories, products, approved reviews, coupons, newsletter) is
  readable/writable where intended by `anon` + `authenticated`.
- Personal data (orders, order items, contact messages, custom orders, notifications)
  is scoped to the owning authenticated user via auth.uid(). Guests may place orders
  (INSERT allowed) but cannot read any orders back.
- Only approved reviews are publicly visible; users manage their own reviews.

3. Notes
- No destructive operations; schema creation is idempotent.
- Order items snapshot product name/price so history survives catalog changes.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  image_url text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category_slug text NOT NULL REFERENCES categories(slug) ON UPDATE CASCADE,
  deity text,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  discount_price numeric(10,2) CHECK (discount_price IS NULL OR discount_price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  size text DEFAULT '',
  weight text DEFAULT '',
  material text NOT NULL DEFAULT 'Natural clay (terracotta)',
  images text[] NOT NULL DEFAULT '{}',
  is_featured boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_best_seller boolean NOT NULL DEFAULT false,
  is_festival_special boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name text NOT NULL DEFAULT 'Customer',
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text DEFAULT '',
  comment text NOT NULL DEFAULT '',
  is_approved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  description text DEFAULT '',
  discount_type text NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent', 'flat')),
  discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
  min_order_value numeric(10,2) NOT NULL DEFAULT 0,
  max_discount numeric(10,2),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text DEFAULT '',
  city text NOT NULL,
  state text NOT NULL,
  pincode text NOT NULL,
  subtotal numeric(10,2) NOT NULL,
  shipping numeric(10,2) NOT NULL DEFAULT 0,
  discount numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL,
  coupon_code text,
  payment_method text NOT NULL DEFAULT 'cod' CHECK (payment_method IN ('cod', 'razorpay')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_slug text DEFAULT '',
  image_url text,
  unit_price numeric(10,2) NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text DEFAULT '',
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  is_resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS custom_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text DEFAULT '',
  deity_or_design text NOT NULL DEFAULT '',
  height text DEFAULT '',
  budget text DEFAULT '',
  needed_by date,
  details text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'quoted', 'in_progress', 'completed', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  email text NOT NULL,
  notified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for frequent lookups
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_slug);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);

-- Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Public catalog: categories & products readable by everyone
DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories" ON categories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products
FOR SELECT TO anon, authenticated USING (true);

-- Reviews: public sees approved; users manage their own
DROP POLICY IF EXISTS "Public read approved reviews" ON reviews;
CREATE POLICY "Public read approved reviews" ON reviews
FOR SELECT TO anon, authenticated USING (is_approved = true);

DROP POLICY IF EXISTS "Users insert own reviews" ON reviews;
CREATE POLICY "Users insert own reviews" ON reviews
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own reviews" ON reviews;
CREATE POLICY "Users update own reviews" ON reviews
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own reviews" ON reviews;
CREATE POLICY "Users delete own reviews" ON reviews
FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Coupons: publicly readable (validation happens client-side against active coupons)
DROP POLICY IF EXISTS "Public read coupons" ON coupons;
CREATE POLICY "Public read coupons" ON coupons
FOR SELECT TO anon, authenticated USING (true);

-- Orders: guests may place, only owner may read/update own orders
DROP POLICY IF EXISTS "Anyone place order" ON orders;
CREATE POLICY "Anyone place order" ON orders
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Owner read orders" ON orders;
CREATE POLICY "Owner read orders" ON orders
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner update orders" ON orders;
CREATE POLICY "Owner update orders" ON orders
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Order items: insert allowed alongside order creation, read scoped through parent order
DROP POLICY IF EXISTS "Anyone insert order items" ON order_items;
CREATE POLICY "Anyone insert order items" ON order_items
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Owner read order items" ON order_items;
CREATE POLICY "Owner read order items" ON order_items
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid())
);

-- Contact messages: anyone may submit; only the author reads their own
DROP POLICY IF EXISTS "Anyone submit message" ON contact_messages;
CREATE POLICY "Anyone submit message" ON contact_messages
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Owner read messages" ON contact_messages;
CREATE POLICY "Owner read messages" ON contact_messages
FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Custom orders: anyone may request; only the author reads their own
DROP POLICY IF EXISTS "Anyone submit custom order" ON custom_orders;
CREATE POLICY "Anyone submit custom order" ON custom_orders
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Owner read custom orders" ON custom_orders;
CREATE POLICY "Owner read custom orders" ON custom_orders
FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Product notifications: signed-in users manage their own; guests may request once
DROP POLICY IF EXISTS "Anyone request notification" ON product_notifications;
CREATE POLICY "Anyone request notification" ON product_notifications
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Owner read notifications" ON product_notifications;
CREATE POLICY "Owner read notifications" ON product_notifications
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner delete notifications" ON product_notifications;
CREATE POLICY "Owner delete notifications" ON product_notifications
FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Newsletter: anyone may subscribe
DROP POLICY IF EXISTS "Anyone subscribe" ON newsletter_subscribers;
CREATE POLICY "Anyone subscribe" ON newsletter_subscribers
FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Grants for the Data API
GRANT SELECT ON categories, products, coupons TO anon, authenticated;
GRANT SELECT ON reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON reviews TO authenticated;
GRANT INSERT ON orders, order_items TO anon, authenticated;
GRANT SELECT, UPDATE ON orders TO authenticated;
GRANT SELECT ON order_items TO authenticated;
GRANT INSERT ON contact_messages, custom_orders, product_notifications, newsletter_subscribers TO anon, authenticated;
GRANT SELECT, DELETE ON product_notifications TO authenticated;
GRANT SELECT ON products TO service_role;
GRANT SELECT, UPDATE ON orders TO service_role;
