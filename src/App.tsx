import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnalyticsTracker } from './components/AnalyticsTracker';
import { Footer } from './components/Footer';
import { IntroFirma } from './components/IntroFirma';
import { Navbar } from './components/Navbar';
import { PromoPopup } from './components/PromoPopup';
import { SiteDataProvider } from './context/SiteDataContext';
import { AdminPage } from './pages/AdminPage';
import { BiografiaPage } from './pages/BiografiaPage';
import { HomePage } from './pages/HomePage';
import { MediaguaStudioPage } from './pages/MediaguaStudioPage';
import { ObrasPage } from './pages/ObrasPage';
import { ProyectosPage } from './pages/ProyectosPage';
import { ServiciosPage } from './pages/ServiciosPage';

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);
  return null;
};

export const App: React.FC = () => {
  return (
    <SiteDataProvider>
      <BrowserRouter>
        <IntroFirma />
        <PromoPopup />
        <ScrollToTop />
        <AnalyticsTracker />
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/obras" element={<ObrasPage />} />
          <Route path="/obras/:categoria" element={<ObrasPage />} />
          <Route path="/proyectos" element={<ProyectosPage />} />
          <Route path="/proyectos/:slug" element={<ProyectosPage />} />
          <Route path="/servicios" element={<ServiciosPage />} />
          <Route path="/biografia" element={<BiografiaPage />} />
          <Route path="/mediagua-studio" element={<MediaguaStudioPage />} />
          <Route path="/mediagua-studio/*" element={<MediaguaStudioPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
        <Footer />
      </BrowserRouter>
    </SiteDataProvider>
  );
};

export default App;
