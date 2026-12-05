import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppRoute, LeadContextData, ServiceFocus } from '../types';
import {
  ALL_ROUTES,
  ROUTE_SEO,
  getCanonicalUrl,
  buildStructuredData,
} from '../seo/seoConfig';

function parseRouteFromLocation(fallback: AppRoute = '/'): AppRoute {
  if (typeof window === 'undefined') {
    return fallback;
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (ALL_ROUTES.includes(path as AppRoute)) {
    return path as AppRoute;
  }
  return '/';
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string
) {
  let el = document.querySelector<HTMLMetaElement>(
    `meta[${selectorAttr}="${attrValue}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>) {
  let el = document.getElementById('pixaco-jsonld') as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = 'pixaco-jsonld';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

interface NavigationContextValue {
  currentRoute: AppRoute;
  navigate: (route: AppRoute) => void;
  leadContext: LeadContextData;
  updateLeadContext: (partial: Partial<LeadContextData>) => void;
  goToConversion: (options: {
    serviceFocus: ServiceFocus;
    preferredMode?: 'schedule' | 'contact';
    contextSummary?: string;
    trainingTopics?: string[];
  }) => void;
  openLogoKit: () => void;
  isLogoKitOpen: boolean;
  closeLogoKit: () => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export function NavigationProvider({
  children,
  initialRoute = '/',
}: {
  children: React.ReactNode;
  initialRoute?: AppRoute;
}) {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    parseRouteFromLocation(initialRoute)
  );
  const [isLogoKitOpen, setIsLogoKitOpen] = useState(false);
  const [leadContext, setLeadContext] = useState<LeadContextData>({
    sourceRoute: initialRoute,
    serviceFocus: 'Evaluación General',
    preferredMode: 'schedule',
    contextSummary: '',
    brief: null,
    trainingTopics: [],
  });

  useEffect(() => {
    const meta = ROUTE_SEO[currentRoute] || ROUTE_SEO['/'];
    const canonicalUrl = getCanonicalUrl(currentRoute);

    document.title = meta.title;
    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('name', 'robots', meta.robots);
    upsertMetaTag('property', 'og:type', meta.ogType);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertCanonical(canonicalUrl);
    upsertJsonLd(buildStructuredData(currentRoute));
  }, [currentRoute]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(parseRouteFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((route: AppRoute) => {
    const normalized = ALL_ROUTES.includes(route) ? route : '/';
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== normalized) {
        window.history.pushState({}, '', normalized);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setCurrentRoute(normalized);
  }, []);

  const updateLeadContext = useCallback((partial: Partial<LeadContextData>) => {
    setLeadContext((prev) => ({ ...prev, ...partial }));
  }, []);

  const goToConversion = useCallback(
    (options: {
      serviceFocus: ServiceFocus;
      preferredMode?: 'schedule' | 'contact';
      contextSummary?: string;
      trainingTopics?: string[];
    }) => {
      setLeadContext((prev) => ({
        ...prev,
        sourceRoute: currentRoute,
        serviceFocus: options.serviceFocus,
        preferredMode: options.preferredMode ?? 'schedule',
        contextSummary: options.contextSummary ?? prev.contextSummary,
        trainingTopics: options.trainingTopics ?? prev.trainingTopics,
      }));
      navigate('/contacto');
    },
    [currentRoute, navigate]
  );

  return (
    <NavigationContext.Provider
      value={{
        currentRoute,
        navigate,
        leadContext,
        updateLeadContext,
        goToConversion,
        openLogoKit: () => setIsLogoKitOpen(true),
        isLogoKitOpen,
        closeLogoKit: () => setIsLogoKitOpen(false),
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used within NavigationProvider');
  }
  return ctx;
}
