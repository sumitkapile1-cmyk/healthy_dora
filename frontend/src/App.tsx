import { Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AdminCustomers from './admin/AdminCustomers';
import AdminEnquiries from './admin/AdminEnquiries';
import AdminHome from './admin/AdminHome';
import AdminLayout from './admin/AdminLayout';
import AdminOrders from './admin/AdminOrders';
import AdminProducts from './admin/AdminProducts';
import {
  AdminAnalytics,
  AdminCategories,
  AdminCoupons,
  AdminInventory,
  AdminPayments,
  AdminSettings,
  AdminWebsite,
} from './admin/AdminViews';
import Layout from './components/Layout';
import Loader from './components/Loader';
import About from './pages/About';
import Account from './pages/Account';
import Addresses from './pages/Addresses';
import BulkOrders from './pages/BulkOrders';
import Cart from './pages/Cart';
import Category from './pages/Category';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import OrderDetail from './pages/OrderDetail';
import Orders from './pages/Orders';
import Privacy from './pages/Privacy';
import Process from './pages/Process';
import Product from './pages/Product';
import Register from './pages/Register';
import Returns from './pages/Returns';
import Search from './pages/Search';
import Shipping from './pages/Shipping';
import Shop from './pages/Shop';
import Terms from './pages/Terms';
import Wishlist from './pages/Wishlist';

export default function App() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        {/* Full-screen CSS Login 20 + OTP Verification */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Owner-Only 3D Enterprise Admin Panel (eagerly bundled for 0ms tab switching) */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminHome />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="enquiries" element={<AdminEnquiries />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="website" element={<AdminWebsite />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Storefront Layout */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/categories" element={<Category />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/search" element={<Search />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/account" element={<Account />} />
          <Route path="/addresses" element={<Addresses />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/process" element={<Process />} />
          <Route path="/bulk-orders" element={<BulkOrders />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/shipping" element={<Shipping />} />
          <Route path="/returns" element={<Returns />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/settings" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
