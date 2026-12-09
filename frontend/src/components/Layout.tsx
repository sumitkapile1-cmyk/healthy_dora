import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AnnouncementBar from './AnnouncementBar';
import BottomNav from './BottomNav';
import Footer from './Footer';
import Header from './Header';
import SiteSidebar from './SiteSidebar';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false); // मोबाइल वरील sidebar drawer

  return (
    <div className="min-h-screen">
      <SiteSidebar mobileOpen={menuOpen} onMobileClose={() => setMenuOpen(false)} />

      {/* site-main: desktop वर sidebar साठी डावीकडे जागा सोडतो */}
      <div className="site-main">
        <AnnouncementBar />
        <Header onMenu={() => setMenuOpen(true)} />
        {/* pb-32: खालचा बार मजकुरावर येऊ नये म्हणून मोबाइलवर जागा सोडतो */}
        <div className="pb-32 md:pb-0">
          <Outlet />
          <Footer />
        </div>
      </div>

      <BottomNav />
    </div>
  );
}