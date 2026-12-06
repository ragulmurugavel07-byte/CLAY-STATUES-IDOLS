import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Twitter, Youtube } from 'lucide-react';

export default function Footer() {
  const whatsappUrl = 'https://wa.me/919894525130?text=Hello!%20I%20have%20a%20question%20about%20clay%20idols.';

  return (
    <footer className="mt-20 bg-earth-950 text-earth-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-clay-600 font-display text-xl text-cream">
              ॐ
            </span>
            <span className="font-display text-xl">Clay Statues &amp; Idols</span>
          </div>
          <p className="mt-2 text-sm font-bold text-gold-300">Ragul M</p>
          <p className="mt-4 text-sm leading-relaxed text-earth-200">
            Handcrafted clay statues, traditional god idols and decorative art, made by artisan
            families using eco-friendly natural clay. Every purchase keeps a 500-year-old craft alive.
          </p>
          <div className="mt-5 flex gap-3">
            {[Instagram, Facebook, Twitter, Youtube].map((Icon, i) => (
              <a
                key={i}
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Social media"
                className="rounded-full bg-earth-800 p-2.5 transition-colors hover:bg-clay-600"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-display text-lg text-gold-300">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/shop" className="text-earth-200 transition-colors hover:text-gold-300">
                Shop All Products
              </Link>
            </li>
            <li>
              <Link to="/festival" className="text-earth-200 transition-colors hover:text-gold-300">
                Festival Specials
              </Link>
            </li>
            <li>
              <Link to="/wishlist" className="text-earth-200 transition-colors hover:text-gold-300">
                My Wishlist
              </Link>
            </li>
            <li>
              <Link to="/cart" className="text-earth-200 transition-colors hover:text-gold-300">
                Shopping Cart
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-lg text-gold-300">Help &amp; Info</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/about" className="text-earth-200 hover:text-gold-300">About Us</Link></li>
            <li><Link to="/contact" className="text-earth-200 hover:text-gold-300">Contact Us</Link></li>
            <li><Link to="/custom-order" className="text-earth-200 hover:text-gold-300">Custom Statue Orders</Link></li>
            <li><Link to="/orders" className="text-earth-200 hover:text-gold-300">Track My Order</Link></li>
            <li><Link to="/account" className="text-earth-200 hover:text-gold-300">My Account</Link></li>
          </ul>
          <div className="mt-5 space-y-2 text-sm text-earth-200">
            <p className="flex items-center gap-2"><Phone size={14} className="text-gold-300" /> +91 98945 25130</p>
            <p className="flex items-center gap-2"><Mail size={14} className="text-gold-300" /> ragulmurugavel07@gmail.com</p>
            <p className="flex items-start gap-2"><MapPin size={14} className="mt-0.5 text-gold-300" /> 748, Road Street, Thideerkuppam, Panruti, Cuddalore, Tamil Nadu 607106</p>
          </div>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-green-600 px-5 py-2.5 text-sm font-bold text-white shadow transition-all hover:-translate-y-0.5 hover:bg-green-500"
          >
            <MessageCircle size={16} /> Chat on WhatsApp
          </a>
        </div>
      </div>

      <div className="border-t border-earth-800 py-5 text-center text-xs text-earth-300">
        © {new Date().getFullYear()} Clay Statues &amp; Idols. Handcrafted with love in India. All prices in INR.
      </div>
    </footer>
  );
}
