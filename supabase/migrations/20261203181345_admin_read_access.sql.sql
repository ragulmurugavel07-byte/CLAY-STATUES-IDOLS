/*
# Admin read access for messages, custom orders, and all reviews

1. Security changes
- Adds SELECT policies so the admin account(s)
  (ragulmurugavel07@gmail.com, admin@claystatues.in) can read:
  - `contact_messages` — contact form submissions from customers
  - `custom_orders` — custom statue requests
  - `reviews` — ALL reviews, including hidden ones, for moderation
- Adds UPDATE on contact_messages (mark resolved) and custom_orders
  (change status) for the admin account(s) only.
- Regular customers keep their existing owner-only access; nothing
  previously allowed is removed.

2. Notes
- Admin identity is matched by auth email, which users cannot edit.
- Idempotent: policies are dropped and recreated.
*/

-- Contact messages: admin can read all and mark resolved
DROP POLICY IF EXISTS "Admin read all messages" ON contact_messages;
CREATE POLICY "Admin read all messages" ON contact_messages
FOR SELECT TO authenticated
USING (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'));

DROP POLICY IF EXISTS "Admin update messages" ON contact_messages;
CREATE POLICY "Admin update messages" ON contact_messages
FOR UPDATE TO authenticated
USING (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'))
WITH CHECK (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'));

-- Custom orders: admin can read all and change status
DROP POLICY IF EXISTS "Admin read all custom orders" ON custom_orders;
CREATE POLICY "Admin read all custom orders" ON custom_orders
FOR SELECT TO authenticated
USING (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'));

DROP POLICY IF EXISTS "Admin update custom orders" ON custom_orders;
CREATE POLICY "Admin update custom orders" ON custom_orders
FOR UPDATE TO authenticated
USING (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'))
WITH CHECK (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'));

-- Reviews: admin can read hidden reviews too, for moderation
DROP POLICY IF EXISTS "Admin read all reviews" ON reviews;
CREATE POLICY "Admin read all reviews" ON reviews
FOR SELECT TO authenticated
USING (auth.email() IN ('ragulmurugavel07@gmail.com', 'admin@claystatues.in'));

-- Grants for the new admin operations
GRANT SELECT, UPDATE ON contact_messages, custom_orders TO authenticated;
GRANT SELECT ON reviews TO authenticated;
