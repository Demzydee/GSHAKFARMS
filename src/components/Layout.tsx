import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { AnnouncementBar } from './AnnouncementBar';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="container page">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <button className="support-fab" aria-label="Chat with support" title="Support chat (coming soon)">
        <MessageCircle size={24} />
      </button>
    </>
  );
}
