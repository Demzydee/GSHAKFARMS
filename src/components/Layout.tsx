import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import * as m from 'motion/react-m';
import { MessageCircle } from 'lucide-react';
import { Toaster } from 'sonner';
import { AnnouncementBar } from './AnnouncementBar';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { BottomNav } from './BottomNav';
import { GridSkeleton } from './Skeleton';
import { useSiteContent } from '../api/queries';

export function Layout() {
  const { pathname } = useLocation();
  const { isPending } = useSiteContent();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  // Wait for the site content (one small request) so visitors never see outdated text flash up first.
  if (isPending) return <div className="page-loading" role="status" aria-label="Loading" />;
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
      <Link to="/contact" className="support-fab" aria-label="Contact support" title="Contact support">
        <MessageCircle size={24} />
      </Link>
      <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 2600 }} />
    </>
  );
}
