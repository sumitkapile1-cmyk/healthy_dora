import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import Footer from './Footer';
import Header from './Header';
import SiteSidebar from './SiteSidebar';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-cream">
      {/* Full-viewport-width top bar starting directly at y=0 */}
      <div className="site-topbar sticky top-0 z-50 w-full">
        <Header onMenu={() => setMenuOpen(true)} />
      </div>

      <SiteSidebar mobileOpen={menuOpen} onMobileClose={() => setMenuOpen(false)} />

      {/* Main content area offset cleanly on desktop */}
      <div className="site-main">
        <div className="pb-32 md:pb-0">
          <Outlet />
          <Footer />
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
