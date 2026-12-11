import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import * as m from 'motion/react-m';
import { MessageCircle } from 'lucide-react';
import { Toaster } from 'sonner';
import { AnnouncementBar } from './AnnouncementBar';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { BottomNav } from './BottomNav';
import { GridSkeleton } from './Skeleton';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <AnnouncementBar />
      <Header />
      <main id="main" className="container page" tabIndex={-1}>
        <Suspense fallback={<GridSkeleton n={10} />}>
          <m.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
            <Outlet />
          </m.div>
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <BottomNav />
      <button className="support-fab" aria-label="Chat with support" title="Support chat (coming soon)">
        <MessageCircle size={24} />
      </button>
      <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 2600 }} />
    </>
  );
}
