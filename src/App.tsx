import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Admin } from './admin/Admin';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ScrollToTop } from './components/ScrollToTop';
import { Toast } from './components/Toast';
import { ShopProvider } from './context/ShopContext';
import { SiteProvider } from './context/SiteContext';
import { Cart } from './pages/Cart';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { ProductDetails } from './pages/ProductDetails';

function Storefront() {
  return (
    <>
      <Header />
      <main className="page-shell">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Home />} />
          <Route path="/produto/:slug" element={<ProductDetails />} />
          <Route path="/carrinho" element={<Cart />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SiteProvider>
        <ShopProvider>
          <ScrollToTop />
          <Routes>
            <Route path="/admin/*" element={<Admin />} />
            <Route path="*" element={<Storefront />} />
          </Routes>
          <Toast />
        </ShopProvider>
      </SiteProvider>
    </BrowserRouter>
  );
}
