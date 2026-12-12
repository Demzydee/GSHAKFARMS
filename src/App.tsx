import { lazy, Suspense } from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, MotionConfig } from 'motion/react';

const loadMotion = () => import('./motion-features').then((r) => r.default);
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';

// Hash routing is only for static previews (VITE_ROUTER=hash); production uses clean URLs.
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;

// Route-level code splitting: only the home page ships in the first bundle.
const Shop = lazy(() => import('./pages/Shop').then((m) => ({ default: m.Shop })));
const ProductDetail = lazy(() => import('./pages/ProductDetail').then((m) => ({ default: m.ProductDetail })));
const Cart = lazy(() => import('./pages/Cart').then((m) => ({ default: m.Cart })));
const Checkout = lazy(() => import('./pages/Checkout').then((m) => ({ default: m.Checkout })));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess').then((m) => ({ default: m.OrderSuccess })));
const AuthPage = lazy(() => import('./pages/Auth').then((m) => ({ default: m.AuthPage })));
const ForgotPassword = lazy(() => import('./pages/Auth').then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/Auth').then((m) => ({ default: m.ResetPassword })));
const Account = lazy(() => import('./pages/Account').then((m) => ({ default: m.Account })));
const RequireCustomer = lazy(() => import('./pages/Account').then((m) => ({ default: m.RequireCustomer })));
const About = lazy(() => import('./pages/Static').then((m) => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Static').then((m) => ({ default: m.Contact })));
const FAQ = lazy(() => import('./pages/Static').then((m) => ({ default: m.FAQ })));
const Policy = lazy(() => import('./pages/Static').then((m) => ({ default: m.Policy })));
const DesignSystem = lazy(() => import('./pages/DesignSystem').then((m) => ({ default: m.DesignSystem })));
// The admin panel is its own bundle, downloaded only when someone opens /admin.
const AdminApp = lazy(() => import('./admin/AdminApp'));
const NotFound = lazy(() => import('./pages/Static').then((m) => ({ default: m.NotFound })));

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } });

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadMotion} strict>
      <MotionConfig reducedMotion="user">
        <Router>
          <AuthProvider>
            <CartProvider>
              <Routes>
                <Route path="admin/*" element={<Suspense fallback={<div className="page-loading" role="status" aria-label="Loading" />}><AdminApp /></Suspense>} />
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="shop" element={<Shop />} />
                  <Route path="products/:slug" element={<ProductDetail />} />
                  <Route path="cart" element={<Cart />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="order/:id" element={<OrderSuccess />} />
                  <Route path="login" element={<AuthPage mode="login" />} />
                  <Route path="register" element={<AuthPage mode="register" />} />
                  <Route path="forgot-password" element={<ForgotPassword />} />
                  <Route path="reset-password" element={<ResetPassword />} />
                  <Route path="account" element={<RequireCustomer><Account /></RequireCustomer>} />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="faq" element={<FAQ />} />
                  <Route path="policies/:slug" element={<Policy />} />
                  <Route path="design-system" element={<DesignSystem />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </CartProvider>
          </AuthProvider>
        </Router>
      </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  );
}
