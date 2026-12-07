from app.db.mongo import col, now_utc

CATEGORIES = [
    {
        'slug': 'ganesha',
        'name': 'Lord Ganesha Idols',
        'description': 'Beloved elephant-headed remover of obstacles, hand-moulded in natural clay.',
        'image_url': None,
        'display_order': 1,
    },
    {
        'slug': 'krishna',
        'name': 'Lord Krishna & Radha',
        'description': 'Playful Krishna, Radha-Krishna pairs and Bal Gopal idols for your mandir.',
        'image_url': None,
        'display_order': 2,
    },
    {
        'slug': 'shiva',
        'name': 'Lord Shiva & Nandi',
        'description': 'Meditating Shiva, Shivling and Nandi idols crafted with devotion.',
        'image_url': None,
        'display_order': 3,
    },
    {
        'slug': 'lakshmi-saraswati',
        'name': 'Lakshmi & Saraswati',
        'description': 'Goddess idols of wealth and wisdom for Diwali, Navratri and gifting.',
        'image_url': None,
        'display_order': 4,
    },
    {
        'slug': 'clay-decor',
        'name': 'Clay Decorative Art',
        'description': 'Dolls, animals, wall art and miniature clay showpieces for your home.',
        'image_url': None,
        'display_order': 5,
    },
    {
        'slug': 'clay-pots',
        'name': 'Clay Pots & Planters',
        'description': 'Terracotta pots, planters and traditional matkas, hand-thrown on the wheel.',
        'image_url': None,
        'display_order': 6,
    },
    {
        'slug': 'lamps',
        'name': 'Traditional Clay Lamps',
        'description': 'Diyas and lamps for pooja rooms, festivals and gifting.',
        'image_url': None,
        'display_order': 7,
    },
    {
        'slug': 'festival',
        'name': 'Festival Collections',
        'description': 'Curated festive sets — Diwali, Navratri, Ganesh Chaturthi and more.',
        'image_url': None,
        'display_order': 8,
    },
]

COUPONS = [
    {'code': 'WELCOME10', 'description': '10% off your first order', 'discount_type': 'percent', 'discount_value': 10, 'min_order_value': 999, 'max_discount': 300, 'is_active': True},
    {'code': 'FESTIVE15', 'description': '15% off festive collection orders above ₹1,999', 'discount_type': 'percent', 'discount_value': 15, 'min_order_value': 1999, 'max_discount': 500, 'is_active': True},
    {'code': 'SAVE100', 'description': 'Flat ₹100 off orders above ₹1,499', 'discount_type': 'flat', 'discount_value': 100, 'min_order_value': 1499, 'max_discount': None, 'is_active': True},
    {'code': 'DIWALI20', 'description': '20% off Diwali special orders above ₹2,499', 'discount_type': 'percent', 'discount_value': 20, 'min_order_value': 2499, 'max_discount': 800, 'is_active': True},
]

PRODUCTS = [
    {'slug': 'ganesha-idol-9inch', 'name': 'Lord Ganesha Idol — 9 inch', 'description': 'A serene Lord Ganesha idol hand-moulded from riverbed clay and finished with natural mineral paints. The intricate crown, necklace and curled trunk are shaped entirely by hand. Ideal for Ganesh Chaturthi, home mandirs and gifting. 100% eco-friendly and dissolves safely in water for visarjan.', 'category_slug': 'ganesha', 'deity': 'Lord Ganesha', 'price': 1299, 'discount_price': 999, 'stock': 25, 'size': '9 inch (23 cm)', 'weight': '850 g', 'material': 'Natural riverbed clay, mineral paints', 'images': [], 'is_featured': True, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'ganesha-idol-12inch', 'name': 'Lord Ganesha Idol — 12 inch', 'description': 'Our signature 12 inch Ganesha with detailed face work, a hand-painted dhoti and a gentle smile that lights up any pooja room. Moulded from organic clay over five days of careful sun-drying. Eco-friendly immersion safe.', 'category_slug': 'ganesha', 'deity': 'Lord Ganesha', 'price': 2299, 'discount_price': 1899, 'stock': 15, 'size': '12 inch (30 cm)', 'weight': '1.9 kg', 'material': 'Natural riverbed clay, mineral paints', 'images': [], 'is_featured': True, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'ganesha-bal-gopal-murti', 'name': 'Bal Ganesha — Cute Baby Ganesha', 'description': "An adorable baby Ganesha crawling with a laddoo in hand — a favourite for gifting and children's rooms. Small, light and hand-painted in cheerful festive colours.", 'category_slug': 'ganesha', 'deity': 'Lord Ganesha', 'price': 449, 'discount_price': 349, 'stock': 40, 'size': '4 inch (10 cm)', 'weight': '180 g', 'material': 'Natural clay, acrylic finish', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'ganesha-wall-hanging', 'name': 'Ganesha Wall Hanging Plate', 'description': 'A decorative terracotta wall plate with Ganesha in bas-relief, framed by hand-etched paisleys. Comes with a hanging hook and stands equally well on a mantelpiece.', 'category_slug': 'ganesha', 'deity': 'Lord Ganesha', 'price': 749, 'discount_price': 599, 'stock': 18, 'size': '10 inch (25 cm) dia', 'weight': '600 g', 'material': 'Terracotta, natural pigments', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': False, 'is_festival_special': False, 'is_active': True},
    {'slug': 'krishna-idol-10inch', 'name': 'Lord Krishna Idol — 10 inch', 'description': 'Krishna playing the flute under a hand-sculpted kadamba tree canopy. Every feather of the peacock feather is painted by hand. A timeless centrepiece for your mandir or living room.', 'category_slug': 'krishna', 'deity': 'Lord Krishna', 'price': 1699, 'discount_price': 1349, 'stock': 20, 'size': '10 inch (25 cm)', 'weight': '950 g', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': True, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'radha-krishna-pair-12inch', 'name': 'Radha-Krishna Pair — 12 inch', 'description': 'A romantic Radha-Krishna duo under one arch, hand-painted in soft pastels with 24k-tone gold accents. Our most gifted idol for weddings and griha pravesh ceremonies.', 'category_slug': 'krishna', 'deity': 'Radha Krishna', 'price': 2899, 'discount_price': 2399, 'stock': 12, 'size': '12 inch (30 cm) x 2', 'weight': '2.4 kg', 'material': 'Natural clay, gold-tone accents', 'images': [], 'is_featured': True, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'bal-krishna-crawling', 'name': 'Bal Krishna Crawling Idol', 'description': 'Little Krishna crawling with a pot of butter — pure joy in clay. Hand-sculpted with a butter pot, flute and anklets.', 'category_slug': 'krishna', 'deity': 'Lord Krishna', 'price': 649, 'discount_price': 499, 'stock': 30, 'size': '5 inch (13 cm)', 'weight': '280 g', 'material': 'Natural clay, acrylic finish', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'krishna-natkhat-gopal', 'name': 'Natkhat Gopal — Krishna with Cow', 'description': "Krishna leaning on his beloved cow with flute in hand. The cow's bells and garland are individually hand-moulded. A large statement idol for spacious mandirs.", 'category_slug': 'krishna', 'deity': 'Lord Krishna', 'price': 2199, 'discount_price': 1799, 'stock': 8, 'size': '13 inch (33 cm)', 'weight': '2.1 kg', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': False, 'is_new_arrival': False, 'is_best_seller': False, 'is_festival_special': True, 'is_active': True},
    {'slug': 'shiva-idol-11inch', 'name': 'Lord Shiva Idol — 11 inch', 'description': 'Shiva deep in meditation on a tiger skin, with flowing jata, crescent moon and third eye. Hand-painted in cool ash tones with a rudraksha beard texture.', 'category_slug': 'shiva', 'deity': 'Lord Shiva', 'price': 1899, 'discount_price': 1499, 'stock': 14, 'size': '11 inch (28 cm)', 'weight': '1.5 kg', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': True, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'shivling-with-nandi', 'name': 'Shivling with Nandi — Pooja Set', 'description': 'A complete Shivling pooja set: black clay shivling on a lotus base with a small Nandi facing it. Includes a tiny kalash for jal abhishek.', 'category_slug': 'shiva', 'deity': 'Lord Shiva', 'price': 999, 'discount_price': 799, 'stock': 22, 'size': '7 inch (18 cm)', 'weight': '900 g', 'material': 'Black clay, terracotta base', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'nandi-idol-6inch', 'name': 'Nandi Idol — 6 inch', 'description': 'A devoted Nandi seated gracefully, hand-moulded with folded legs and ornate hump. Pairs beautifully with any Shivling or stands alone as a guardian idol.', 'category_slug': 'shiva', 'deity': 'Nandi', 'price': 599, 'discount_price': 469, 'stock': 26, 'size': '6 inch (15 cm)', 'weight': '450 g', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': False, 'is_new_arrival': False, 'is_best_seller': False, 'is_festival_special': False, 'is_active': True},
    {'slug': 'shiva-parivar-14inch', 'name': 'Shiva Parivar — 14 inch Family Set', 'description': 'The complete divine family — Shiva, Parvati, Ganesha and Kartikeya together on one sculpted base. Our largest and most detailed set, taking artisans over two weeks to finish.', 'category_slug': 'shiva', 'deity': 'Shiva Parivar', 'price': 4499, 'discount_price': 3699, 'stock': 6, 'size': '14 inch (36 cm)', 'weight': '3.8 kg', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': True, 'is_new_arrival': True, 'is_best_seller': False, 'is_festival_special': True, 'is_active': True},
    {'slug': 'lakshmi-devi-idol-9inch', 'name': 'Lakshmi Devi Idol — 9 inch', 'description': 'Goddess Lakshmi seated on a hand-sculpted lotus, coins cascading from one palm. Traditional maroon-and-gold finish — the heart of every Diwali pooja.', 'category_slug': 'lakshmi-saraswati', 'deity': 'Lakshmi Devi', 'price': 1499, 'discount_price': 1199, 'stock': 24, 'size': '9 inch (23 cm)', 'weight': '900 g', 'material': 'Natural clay, gold-tone accents', 'images': [], 'is_featured': True, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'saraswati-devi-idol-9inch', 'name': 'Saraswati Devi Idol — 9 inch', 'description': 'Goddess Saraswati with veena in hand, dressed in white and gold. A beloved gift during Navratri, Vasant Panchami and for students before exams.', 'category_slug': 'lakshmi-saraswati', 'deity': 'Saraswati Devi', 'price': 1499, 'discount_price': 1199, 'stock': 21, 'size': '9 inch (23 cm)', 'weight': '880 g', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': False, 'is_festival_special': True, 'is_active': True},
    {'slug': 'lakshmi-ganesha-set', 'name': 'Lakshmi-Ganesha Diwali Set', 'description': 'The classic Diwali duo — Lakshmi and Ganesha idols sized to sit together on one chowki, with a matching pair of diyas included.', 'category_slug': 'lakshmi-saraswati', 'deity': 'Lakshmi & Ganesha', 'price': 2199, 'discount_price': 1749, 'stock': 16, 'size': '8 inch (20 cm) x 2', 'weight': '1.6 kg', 'material': 'Natural clay, gold-tone accents', 'images': [], 'is_featured': False, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'durga-devi-idol-10inch', 'name': 'Durga Devi Idol — 10 inch', 'description': 'Goddess Durga mounted on her lion, ten hands complete with weapons, cape flowing. A powerful Navratri centrepiece hand-painted in festive reds and golds.', 'category_slug': 'lakshmi-saraswati', 'deity': 'Durga Devi', 'price': 1999, 'discount_price': 1599, 'stock': 10, 'size': '10 inch (25 cm)', 'weight': '1.4 kg', 'material': 'Natural clay, mineral paints', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'traditional-thakur-dolls', 'name': 'Traditional Thakurji Dolls', 'description': 'A pair of cloth-and-clay Thakurji dolls dressed in real zari-bordered clothes, in the style of Rajasthani home shrines. Changeable outfits included.', 'category_slug': 'clay-decor', 'deity': None, 'price': 899, 'discount_price': 749, 'stock': 35, 'size': '8 inch (20 cm) x 2', 'weight': '500 g', 'material': 'Clay body, zari fabric, beads', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'terracotta-horse', 'name': 'Terracotta Banka Horse Showpiece', 'description': 'The famous Banka horse of Bankura, West Bengal — tall, elegant and hand-shaped from a single mass of clay. A striking piece for consoles and entryways.', 'category_slug': 'clay-decor', 'deity': None, 'price': 1249, 'discount_price': 999, 'stock': 14, 'size': '12 inch (30 cm) tall', 'weight': '1.2 kg', 'material': 'Terracotta', 'images': [], 'is_featured': True, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'clay-birds-wall-art', 'name': 'Clay Birds Wall Art Panel', 'description': 'Seven hand-moulded birds in flight on jute cords, glazed in earthy tones. Brings warmth to living room walls, staircases and balconies.', 'category_slug': 'clay-decor', 'deity': None, 'price': 1149, 'discount_price': 899, 'stock': 12, 'size': '36 inch (90 cm) long', 'weight': '800 g', 'material': 'Terracotta, jute cord, matte glaze', 'images': [], 'is_featured': True, 'is_new_arrival': True, 'is_best_seller': False, 'is_festival_special': False, 'is_active': True},
    {'slug': 'miniature-clay-village-set', 'name': 'Miniature Clay Village Set', 'description': 'A nine-piece miniature village — huts, wells, farmers and cattle — recreating rural India on your shelf. A collector favourite and great gift.', 'category_slug': 'clay-decor', 'deity': None, 'price': 1099, 'discount_price': 899, 'stock': 19, 'size': 'Village 18 inch (46 cm) wide', 'weight': '700 g', 'material': 'Natural clay, water-based paints', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'terracotta-planter-ganesha', 'name': 'Ganesha Face Planter', 'description': "A small planter with Ganesha's calm face moulded on the front, drainage hole included. Perfect for succulents, tulsi or desk plants.", 'category_slug': 'clay-pots', 'deity': None, 'price': 549, 'discount_price': 429, 'stock': 45, 'size': '5 inch (13 cm) dia', 'weight': '420 g', 'material': 'Terracotta', 'images': [], 'is_featured': True, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'terracotta-matka-set', 'name': 'Traditional Water Matka Set', 'description': 'Hand-thrown matka with matching glasses that naturally cools water. Unglazed inside, food-safe, and shaped by potters of Kutch.', 'category_slug': 'clay-pots', 'deity': None, 'price': 899, 'discount_price': 749, 'stock': 28, 'size': 'Matka 9 inch (23 cm)', 'weight': '2.2 kg', 'material': 'Unglazed terracotta', 'images': [], 'is_featured': False, 'is_new_arrival': False, 'is_best_seller': True, 'is_festival_special': False, 'is_active': True},
    {'slug': 'diya-set-of-12', 'name': 'Handmade Diyas — Set of 12', 'description': 'Twelve hand-pressed diyas in four classic designs, painted in festive colours. Burn clean with cotton wicks — reusable for years.', 'category_slug': 'lamps', 'deity': None, 'price': 399, 'discount_price': 299, 'stock': 60, 'size': '2.5 inch (6 cm) x 12', 'weight': '700 g', 'material': 'Natural clay, oil paints', 'images': [], 'is_featured': False, 'is_new_arrival': True, 'is_best_seller': True, 'is_festival_special': True, 'is_active': True},
    {'slug': 'brass-look-clay-lantern', 'name': 'Clay Lantern with Jali Cutwork', 'description': 'A cylinder lantern with hand-cut jali lattice that throws beautiful shadow patterns when lit. Works with tealights or a small diya inside.', 'category_slug': 'lamps', 'deity': None, 'price': 799, 'discount_price': 649, 'stock': 17, 'size': '8 inch (20 cm) tall', 'weight': '650 g', 'material': 'Terracotta, matte glaze', 'images': [], 'is_featured': True, 'is_new_arrival': True, 'is_best_seller': False, 'is_festival_special': True, 'is_active': True},
]


def seed_catalog() -> None:
    now = now_utc()
    if col('categories').count_documents({}) == 0:
        col('categories').insert_many([{**c, 'created_at': now} for c in CATEGORIES])
    if col('coupons').count_documents({}) == 0:
        col('coupons').insert_many([{**c, 'created_at': now} for c in COUPONS])
    if col('products').count_documents({}) == 0:
        col('products').insert_many([{**p, 'created_at': now, 'updated_at': now} for p in PRODUCTS])
