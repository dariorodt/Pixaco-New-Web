import { useState, useEffect } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import HomeOverview from './components/HomeOverview';
import SoftwareDevelopment from './components/SoftwareDevelopment';
import EnterpriseEngineering from './components/EnterpriseEngineering';
import StrategicConsulting from './components/StrategicConsulting';
import Training from './components/Training';
import ContactForm from './components/ContactForm';
import AdminBackoffice from './components/AdminBackoffice';
import TestimonialsSection from './components/TestimonialsSection';
import InsightsPage from './components/InsightsPage';
import ProjectsPage from './components/ProjectsPage';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { PublicContentProvider } from './context/PublicContentContext';
import { AppRoute } from './types';
import { Terminal, Shield, ArrowUp, Mail, MapPin, Globe } from 'lucide-react';

function AppShell() {
  const { currentRoute, navigate } = useNavigation();
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleExploreServices = () => {
    const target = document.querySelector('#servicios');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentRoute === '/admin') {
    return <AdminBackoffice />;
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col font-sans selection:bg-brand-primary/30 selection:text-white antialiased">
      <div className="print:hidden">
        <Header />
      </div>

      <main className="flex-grow">
        {currentRoute === '/' && (
          <>
            <Hero onExploreServices={handleExploreServices} />
            <HomeOverview />
            <TestimonialsSection />
            <ContactForm />
          </>
        )}

        {currentRoute === '/desarrollo' && <SoftwareDevelopment />}
        {currentRoute === '/ingenieria' && <EnterpriseEngineering />}
        {currentRoute === '/consultoria' && <StrategicConsulting />}
        {currentRoute === '/capacitacion' && <Training />}
        {currentRoute === '/insights' && <InsightsPage />}
        {currentRoute === '/proyectos' && <ProjectsPage />}

        {currentRoute === '/contacto' && (
          <div className="pt-16">
            <ContactForm asPage />
          </div>
        )}
      </main>

      {/* Corporate Footer */}
      <footer className="bg-brand-card border-t border-brand-border/60 py-16 text-gray-400 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Logo Brand info */}
          <div className="md:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="flex items-center space-x-3 w-fit"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white font-bold shadow-md">
                <Terminal className="w-5 h-5" />
              </div>
              <div>
                <span className="font-display font-black text-xl tracking-tight text-white block">
                  PIXACO
                </span>
                <span className="font-mono text-[10px] tracking-widest text-brand-primary uppercase block -mt-1 font-semibold">
                  Software Studio
                </span>
              </div>
            </a>

            <p className="font-sans text-xs leading-relaxed max-w-sm text-gray-400">
              Socios de ingeniería de software a la medida para organizaciones y fundadores. Traducimos procesos complejos en sistemas seguros, mantenibles y robustos.
            </p>

            <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
              <Shield className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Propiedad Intelectual e Integridad de Datos</span>
            </div>
          </div>

          {/* Sitemaps */}
          <div className="md:col-span-4 grid grid-cols-2 gap-8">
            <div>
              <span className="font-display font-bold text-xs text-white uppercase tracking-wider block mb-4">
                Verticales
              </span>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <button
                    onClick={() => navigate('/desarrollo')}
                    className="hover:text-brand-primary transition-colors cursor-pointer text-left"
                  >
                    Desarrollo de Software
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/ingenieria')}
                    className="hover:text-brand-primary transition-colors cursor-pointer text-left"
                  >
                    Ingeniería Empresarial
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/consultoria')}
                    className="hover:text-brand-primary transition-colors cursor-pointer text-left"
                  >
                    Consultoría Tecnológica
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/capacitacion')}
                    className="hover:text-brand-primary transition-colors cursor-pointer text-left"
                  >
                    Capacitación Corporativa
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <span className="font-display font-bold text-xs text-white uppercase tracking-wider block mb-4">
                Estudio y Contacto
              </span>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <button
                    onClick={() => navigate('/insights')}
                    className="hover:text-brand-primary transition-colors cursor-pointer text-left"
                  >
                    Insights Técnicos
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/proyectos')}
                    className="hover:text-brand-primary transition-colors cursor-pointer text-left"
                  >
                    Logros y Proyectos
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/contacto')}
                    className="hover:text-brand-secondary transition-colors cursor-pointer text-left"
                  >
                    Agendar Sesión Técnica
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/consultoria')}
                    className="hover:text-brand-secondary transition-colors cursor-pointer text-left"
                  >
                    Brief de Descubrimiento
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/admin')}
                    className="hover:text-brand-secondary transition-colors cursor-pointer text-left"
                  >
                    Backoffice
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Corporate Contact info */}
          <div className="md:col-span-4 space-y-4">
            <span className="font-display font-bold text-xs text-white uppercase tracking-wider block mb-4">
              Atención Corporativa
            </span>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-brand-primary shrink-0" />
                <span>Sede en Venezuela · Operación Remota (Latinoamérica y España)</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-primary shrink-0" />
                <a href="mailto:ingenieria@pixaco.dev" className="hover:text-white transition-colors">
                  ingenieria@pixaco.dev
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-brand-primary shrink-0" />
                <span>pixaco.dev</span>
              </div>

              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 text-brand-primary shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M22 12.06C22 6.505 17.523 2 12 2S2 6.505 2 12.06c0 5.022 3.657 9.184 8.438 9.94v-7.03H7.898v-2.91h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.57v1.887h2.773l-.443 2.91h-2.33V22c4.78-.756 8.437-4.918 8.437-9.94z" />
                </svg>
                <a
                  href="https://www.facebook.com/pixacostudios/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook de Pixaco Software Studio"
                  className="hover:text-white transition-colors"
                >
                  Facebook · @pixacostudios
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 text-brand-primary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
                <a
                  href="https://www.instagram.com/pixacosoftware/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram de Pixaco Software Studio"
                  className="hover:text-white transition-colors"
                >
                  Instagram · @pixacosoftware
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-brand-border/40 flex flex-col sm:flex-row justify-between items-center text-xs gap-4 text-gray-500">
          <span>© 2026 Pixaco Software Studio. Todos los derechos reservados.</span>
          <div className="flex gap-4 font-mono text-[10px]">
            <button
              onClick={() => navigate('/contacto')}
              className="hover:text-gray-300 cursor-pointer"
            >
              AUTORIZACIÓN DE CONTACTO
            </button>
            <span>•</span>
            <button
              onClick={() => navigate('/admin')}
              className="hover:text-gray-300 cursor-pointer"
            >
              BACKOFFICE
            </button>
          </div>
        </div>
      </footer>

      {showScrollTop && (
        <button
          onClick={handleScrollTop}
          className="fixed bottom-6 right-6 p-3 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-lg shadow-brand-primary/20 hover:opacity-90 active:scale-95 transition-all z-40 cursor-pointer print:hidden"
          title="Subir al inicio"
          aria-label="Subir al inicio"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}

export default function App({ initialRoute = '/' }: { initialRoute?: AppRoute }) {
  return (
    <NavigationProvider initialRoute={initialRoute}>
      <PublicContentProvider>
        <AppShell />
      </PublicContentProvider>
    </NavigationProvider>
  );
}
