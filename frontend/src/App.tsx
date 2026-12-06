import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { ToastProvider } from '@/contexts/ToastContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ToastContainer from '@/components/ToastContainer';
import RequireAuth from '@/components/RequireAuth';

const PortalSelectPage = lazy(() => import('@/pages/PortalSelectPage'));
const HomePage = lazy(() => import('@/pages/shop/HomePage'));
const ShopPage = lazy(() => import('@/pages/shop/ShopPage'));
const ProductDetailPage = lazy(() => import('@/pages/shop/ProductDetailPage'));
const CartPage = lazy(() => import('@/pages/shop/CartPage'));
const WishlistPage = lazy(() => import('@/pages/shop/WishlistPage'));
const CheckoutPage = lazy(() => import('@/pages/shop/CheckoutPage'));
const OrderConfirmationPage = lazy(() => import('@/pages/customer/OrderConfirmationPage'));
const LoginPage = lazy(() => import('@/pages/customer/LoginPage'));
const AccountPage = lazy(() => import('@/pages/customer/AccountPage'));
const OrdersPage = lazy(() => import('@/pages/customer/OrdersPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const CustomOrderPage = lazy(() => import('@/pages/CustomOrderPage'));
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));

function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      Loading...
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function CustomerShell() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar searchQuery={searchQuery} onSearch={setSearchQuery} />
      <main className="flex-1">
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/home" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/festival" element={<ShopPage mode="festival" />} />
            <Route path="/category/:slug" element={<Navigate to="/shop" replace />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signin" element={<LoginPage />} />
            <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/custom-order" element={<CustomOrderPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>
            <WishlistProvider>
              <ScrollToTop />
              <Suspense fallback={<PageLoading />}>
                <Routes>
                  {/* Portal chooser — pick Admin or Customer */}
                  <Route path="/" element={<PortalSelectPage />} />
                  {/* Admin portal — own dark layout, no shop navbar/footer */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route
                    path="/admin"
                    element={
                      <RequireAuth admin>
                        <AdminPage />
                      </RequireAuth>
                    }
                  />
                  {/* Customer portal — full shop experience */}
                  <Route path="/*" element={<CustomerShell />} />
                </Routes>
              </Suspense>
              <ToastContainer />
            </WishlistProvider>
          </CartProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
