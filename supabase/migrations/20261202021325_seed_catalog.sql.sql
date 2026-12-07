/*
# Seed categories, coupons, and sample products

1. Data
- 8 categories: all-products style root categories used for shop navigation
  (ganesha, krishna, shiva-parivar, lakshmi-saraswati, clay-decor, clay-pots, lamps, festival).
- 4 coupons: WELCOME10 (10%), FESTIVE15 (15% capped), SAVE100 (flat 100), DIWALI20 (20% capped).
- 24 sample products across all categories with realistic INR pricing, sizes,
  weights, materials, and flag combinations (featured / new / best-seller / festival).

2. Security
- No changes; tables already have RLS policies and grants.

3. Notes
- Idempotent: uses ON CONFLICT on slugs/codes; safe to re-run.
*/

INSERT INTO categories (slug, name, description, display_order) VALUES
  ('ganesha', 'Lord Ganesha Idols', 'Beloved elephant-headed remover of obstacles, hand-moulded in natural clay.', 1),
  ('krishna', 'Lord Krishna & Radha', 'Playful Krishna, Radha-Krishna pairs and Bal Gopal idols for your mandir.', 2),
  ('shiva', 'Lord Shiva & Nandi', 'Meditating Shiva, Shivling and Nandi idols crafted with devotion.', 3),
  ('lakshmi-saraswati', 'Lakshmi & Saraswati', 'Goddess idols of wealth and wisdom for Diwali, Navratri and gifting.', 4),
  ('clay-decor', 'Clay Decorative Art', 'Dolls, animals, wall art and miniature clay showpieces for your home.', 5),
  ('clay-pots', 'Clay Pots & Planters', 'Terracotta pots, planters and traditional matkas, hand-thrown on the wheel.', 6),
  ('lamps', 'Traditional Clay Lamps', 'Diyas and lamps for pooja rooms, festivals and gifting.', 7),
  ('festival', 'Festival Collections', 'Curated festive sets — Diwali, Navratri, Ganesh Chaturthi and more.', 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO coupons (code, description, discount_type, discount_value, min_order_value, max_discount, is_active) VALUES
  ('WELCOME10', '10% off your first order', 'percent', 10, 999, 300, true),
  ('FESTIVE15', '15% off festive collection orders above ₹1,999', 'percent', 15, 1999, 500, true),
  ('SAVE100', 'Flat ₹100 off orders above ₹1,499', 'flat', 100, 1499, NULL, true),
  ('DIWALI20', '20% off Diwali special orders above ₹2,499', 'percent', 20, 2499, 800, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO products (slug, name, description, category_slug, deity, price, discount_price, stock, size, weight, material, images, is_featured, is_new_arrival, is_best_seller, is_festival_special) VALUES
  ('ganesha-idol-9inch', 'Lord Ganesha Idol — 9 inch', 'A serene Lord Ganesha idol hand-moulded from riverbed clay and finished with natural mineral paints. The intricate crown, necklace and curled trunk are shaped entirely by hand. Ideal for Ganesh Chaturthi, home mandirs and gifting. 100% eco-friendly and dissolves safely in water for visarjan.', 'ganesha', 'Lord Ganesha', 1299, 999, 25, '9 inch (23 cm)', '850 g', 'Natural riverbed clay, mineral paints', '{}', true, false, true, true),
  ('ganesha-idol-12inch', 'Lord Ganesha Idol — 12 inch', 'Our signature 12 inch Ganesha with detailed face work, a hand-painted dhoti and a gentle smile that lights up any pooja room. Moulded from organic clay over five days of careful sun-drying. Eco-friendly immersion safe.', 'ganesha', 'Lord Ganesha', 2299, 1899, 15, '12 inch (30 cm)', '1.9 kg', 'Natural riverbed clay, mineral paints', '{}', true, false, true, true),
  ('ganesha-bal-gopal-murti', 'Bal Ganesha — Cute Baby Ganesha', 'An adorable baby Ganesha crawling with a laddoo in hand — a favourite for gifting and children''s rooms. Small, light and hand-painted in cheerful festive colours.', 'ganesha', 'Lord Ganesha', 449, 349, 40, '4 inch (10 cm)', '180 g', 'Natural clay, acrylic finish', '{}', false, true, true, false),
  ('ganesha-wall-hanging', 'Ganesha Wall Hanging Plate', 'A decorative terracotta wall plate with Ganesha in bas-relief, framed by hand-etched paisleys. Comes with a hanging hook and stands equally well on a mantelpiece.', 'ganesha', 'Lord Ganesha', 749, 599, 18, '10 inch (25 cm) dia', '600 g', 'Terracotta, natural pigments', '{}', false, true, false, false),
  ('krishna-idol-10inch', 'Lord Krishna Idol — 10 inch', 'Krishna playing the flute under a hand-sculpted kadamba tree canopy. Every feather of the peacock feather is painted by hand. A timeless centrepiece for your mandir or living room.', 'krishna', 'Lord Krishna', 1699, 1349, 20, '10 inch (25 cm)', '950 g', 'Natural clay, mineral paints', '{}', true, false, true, true),
  ('radha-krishna-pair-12inch', 'Radha-Krishna Pair — 12 inch', 'A romantic Radha-Krishna duo under one arch, hand-painted in soft pastels with 24k-tone gold accents. Our most gifted idol for weddings and griha pravesh ceremonies.', 'krishna', 'Radha Krishna', 2899, 2399, 12, '12 inch (30 cm) x 2', '2.4 kg', 'Natural clay, gold-tone accents', '{}', true, true, true, true),
  ('bal-krishna-crawling', 'Bal Krishna Crawling Idol', 'Little Krishna crawling with a pot of butter — pure joy in clay. Hand-sculpted with a butter pot, flute and anklets.', 'krishna', 'Lord Krishna', 649, 499, 30, '5 inch (13 cm)', '280 g', 'Natural clay, acrylic finish', '{}', false, true, true, false),
  ('krishna-natkhat-gopal', 'Natkhat Gopal — Krishna with Cow', 'Krishna leaning on his beloved cow with flute in hand. The cow''s bells and garland are individually hand-moulded. A large statement idol for spacious mandirs.', 'krishna', 'Lord Krishna', 2199, 1799, 8, '13 inch (33 cm)', '2.1 kg', 'Natural clay, mineral paints', '{}', false, false, false, true),
  ('shiva-idol-11inch', 'Lord Shiva Idol — 11 inch', 'Shiva deep in meditation on a tiger skin, with flowing jata, crescent moon and third eye. Hand-painted in cool ash tones with a rudraksha beard texture.', 'shiva', 'Lord Shiva', 1899, 1499, 14, '11 inch (28 cm)', '1.5 kg', 'Natural clay, mineral paints', '{}', true, true, true, false),
  ('shivling-with-nandi', 'Shivling with Nandi — Pooja Set', 'A complete Shivling pooja set: black clay shivling on a lotus base with a small Nandi facing it. Includes a tiny kalash for jal abhishek.', 'shiva', 'Lord Shiva', 999, 799, 22, '7 inch (18 cm)', '900 g', 'Black clay, terracotta base', '{}', false, true, true, true),
  ('nandi-idol-6inch', 'Nandi Idol — 6 inch', 'A devoted Nandi seated gracefully, hand-moulded with folded legs and ornate hump. Pairs beautifully with any Shivling or stands alone as a guardian idol.', 'shiva', 'Nandi', 599, 469, 26, '6 inch (15 cm)', '450 g', 'Natural clay, mineral paints', '{}', false, false, false, false),
  ('shiva-parivar-14inch', 'Shiva Parivar — 14 inch Family Set', 'The complete divine family — Shiva, Parvati, Ganesha and Kartikeya together on one sculpted base. Our largest and most detailed set, taking artisans over two weeks to finish.', 'shiva', 'Shiva Parivar', 4499, 3699, 6, '14 inch (36 cm)', '3.8 kg', 'Natural clay, mineral paints', '{}', true, true, false, true),
  ('lakshmi-devi-idol-9inch', 'Lakshmi Devi Idol — 9 inch', 'Goddess Lakshmi seated on a hand-sculpted lotus, coins cascading from one palm. Traditional maroon-and-gold finish — the heart of every Diwali pooja.', 'lakshmi-saraswati', 'Lakshmi Devi', 1499, 1199, 24, '9 inch (23 cm)', '900 g', 'Natural clay, gold-tone accents', '{}', true, false, true, true),
  ('saraswati-devi-idol-9inch', 'Saraswati Devi Idol — 9 inch', 'Goddess Saraswati with veena in hand, dressed in white and gold. A beloved gift during Navratri, Vasant Panchami and for students before exams.', 'lakshmi-saraswati', 'Saraswati Devi', 1499, 1199, 21, '9 inch (23 cm)', '880 g', 'Natural clay, mineral paints', '{}', false, true, false, true),
  ('lakshmi-ganesha-set', 'Lakshmi-Ganesha Diwali Set', 'The classic Diwali duo — Lakshmi and Ganesha idols sized to sit together on one chowki, with a matching pair of diyas included.', 'lakshmi-saraswati', 'Lakshmi & Ganesha', 2199, 1749, 16, '8 inch (20 cm) x 2', '1.6 kg', 'Natural clay, gold-tone accents', '{}', false, false, true, true),
  ('durga-devi-idol-10inch', 'Durga Devi Idol — 10 inch', 'Goddess Durga mounted on her lion, ten hands complete with weapons, cape flowing. A powerful Navratri centrepiece hand-painted in festive reds and golds.', 'lakshmi-saraswati', 'Durga Devi', 1999, 1599, 10, '10 inch (25 cm)', '1.4 kg', 'Natural clay, mineral paints', '{}', false, true, true, true),
  ('traditional-thakur-dolls', 'Traditional Thakurji Dolls', 'A pair of cloth-and-clay Thakurji dolls dressed in real zari-bordered clothes, in the style of Rajasthani home shrines. Changeable outfits included.', 'clay-decor', NULL, 899, 749, 35, '8 inch (20 cm) x 2', '500 g', 'Clay body, zari fabric, beads', '{}', false, true, true, false),
  ('terracotta-horse', 'Terracotta Banka Horse Showpiece', 'The famous Banka horse of Bankura, West Bengal — tall, elegant and hand-shaped from a single mass of clay. A striking piece for consoles and entryways.', 'clay-decor', NULL, 1249, 999, 14, '12 inch (30 cm) tall', '1.2 kg', 'Terracotta', '{}', true, false, true, false),
  ('clay-birds-wall-art', 'Clay Birds Wall Art Panel', 'Seven hand-moulded birds in flight on jute cords, glazed in earthy tones. Brings warmth to living room walls, staircases and balconies.', 'clay-decor', NULL, 1149, 899, 12, '36 inch (90 cm) long', '800 g', 'Terracotta, jute cord, matte glaze', '{}', true, true, false, false),
  ('miniature-clay-village-set', 'Miniature Clay Village Set', 'A nine-piece miniature village — huts, wells, farmers and cattle — recreating rural India on your shelf. A collector favourite and great gift.', 'clay-decor', NULL, 1099, 899, 19, 'Village 18 inch (46 cm) wide', '700 g', 'Natural clay, water-based paints', '{}', false, true, true, false),
  ('terracotta-planter-ganesha', 'Ganesha Face Planter', 'A small planter with Ganesha''s calm face moulded on the front, drainage hole included. Perfect for succulents, tulsi or desk plants.', 'clay-pots', NULL, 549, 429, 45, '5 inch (13 cm) dia', '420 g', 'Terracotta', '{}', true, true, true, false),
  ('terracotta-matka-set', 'Traditional Water Matka Set', 'Hand-thrown matka with matching glasses that naturally cools water. Unglazed inside, food-safe, and shaped by potters of Kutch.', 'clay-pots', NULL, 899, 749, 28, 'Matka 9 inch (23 cm)', '2.2 kg', 'Unglazed terracotta', '{}', false, false, true, false),
  ('diya-set-of-12', 'Handmade Diyas — Set of 12', 'Twelve hand-pressed diyas in four classic designs, painted in festive colours. Burn clean with cotton wicks — reusable for years.', 'lamps', NULL, 399, 299, 60, '2.5 inch (6 cm) x 12', '700 g', 'Natural clay, oil paints', '{}', false, true, true, true),
  ('brass-look-clay-lantern', 'Clay Lantern with Jali Cutwork', 'A cylinder lantern with hand-cut jali lattice that throws beautiful shadow patterns when lit. Works with tealights or a small diya inside.', 'lamps', NULL, 799, 649, 17, '8 inch (20 cm) tall', '650 g', 'Terracotta, matte glaze', '{}', true, true, false, true)
ON CONFLICT (slug) DO NOTHING;

GRANT SELECT ON categories, products, coupons, reviews TO anon, authenticated;