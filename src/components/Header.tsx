import React, { useState } from 'react';
import { Terminal, Menu, X, Calendar } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { AppRoute } from '../types';

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentRoute, navigate, goToConversion } = useNavigation();

  const navItems: { label: string; route: AppRoute }[] = [
    { label: 'Inicio', route: '/' },
    { label: 'Desarrollo', route: '/desarrollo' },
    { label: 'Ingeniería', route: '/ingenieria' },
    { label: 'Consultoría', route: '/consultoria' },
    { label: 'Capacitación', route: '/capacitacion' },
  ];

  const handleNav = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(route);
  };

  const handleScheduleCta = () => {
    setMobileMenuOpen(false);
    goToConversion({
      serviceFocus:
        currentRoute === '/desarrollo'
          ? 'Desarrollo de Software'
          : currentRoute === '/ingenieria'
            ? 'Ingeniería Empresarial'
            : currentRoute === '/consultoria'
              ? 'Consultoría Tecnológica'
              : currentRoute === '/capacitacion'
                ? 'Capacitación Corporativa'
                : 'Evaluación General',
      preferredMode: 'schedule',
    });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-brand-border backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-18">
          {/* Zone 1: Clean single-line brand lockup */}
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-lg"
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-md shadow-brand-primary/15">
              <Terminal className="w-4 h-4" />
            </div>
            <span className="font-display font-extrabold text-lg tracking-tight text-white group-hover:text-brand-primary transition-colors">
              PIXACO
            </span>
          </a>

          {/* Zone 2: Single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
            {navItems.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  onClick={(e) => handleNav(e, item.route)}
                  className={`relative py-1 font-sans text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive ? 'text-brand-primary' : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-brand-primary rounded-full" />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="hidden md:flex items-center shrink-0">
            <button
              onClick={handleScheduleCta}
              className="px-4 py-2 rounded-xl font-display text-sm font-semibold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-lg shadow-brand-primary/20 cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Agendar Sesión</span>
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-brand-card focus:outline-none transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-b border-brand-border px-4 pt-3 pb-5 space-y-2">
          {navItems.map((item) => {
            const isActive = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleNav(e, item.route)}
                className={`block px-3 py-2.5 rounded-lg font-sans text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-brand-primary bg-brand-card/70'
                    : 'text-gray-300 hover:bg-brand-card hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <div className="pt-3 border-t border-brand-border/60">
            <button
              onClick={handleScheduleCta}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary font-display text-sm font-semibold text-white shadow-lg shadow-brand-primary/20 cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Agendar Sesión Técnica</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
