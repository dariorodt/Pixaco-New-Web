import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AppRoute,
  InsightRecord,
  LeadContextData,
  ServiceFocus,
  TestimonialRecord,
} from '../types';
import {
  ALL_ROUTES,
  ROUTE_SEO,
  SITE_URL,
  getCanonicalUrl,
  getInsightCanonicalUrl,
  buildStructuredData,
  buildInsightStructuredData,
} from '../seo/seoConfig';

interface ParsedLocation {
  route: AppRoute;
  insightSlug: string | null;
}

function parseLocation(fallback: AppRoute = '/'): ParsedLocation {
  if (typeof window === 'undefined') {
    return { route: fallback, insightSlug: null };
  }
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const insightMatch = cleanPath.match(/^\/insights\/([a-z0-9-]+)$/i);
  if (insightMatch) {
    return { route: '/insights', insightSlug: insightMatch[1].toLowerCase() };
  }
  if (ALL_ROUTES.includes(cleanPath as AppRoute)) {
    return { route: cleanPath as AppRoute, insightSlug: null };
  }
  return { route: '/', insightSlug: null };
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
  insightSlug: string | null;
  navigate: (route: AppRoute) => void;
  navigateToInsight: (slug: string) => void;
  leadContext: LeadContextData;
  updateLeadContext: (partial: Partial<LeadContextData>) => void;
  goToConversion: (options: {
    serviceFocus: ServiceFocus;
    preferredMode?: 'schedule' | 'contact';
    contextSummary?: string;
    trainingTopics?: string[];
  }) => void;
  applyInsightSeo: (insight: InsightRecord) => void;
  applyHomeTestimonialsSeo: (testimonials: TestimonialRecord[]) => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

export function NavigationProvider({
  children,
  initialRoute = '/',
}: {
  children: React.ReactNode;
  initialRoute?: AppRoute;
}) {
  const [locationState, setLocationState] = useState<ParsedLocation>(() =>
    parseLocation(initialRoute)
  );
  const [leadContext, setLeadContext] = useState<LeadContextData>({
    sourceRoute: initialRoute,
    serviceFocus: 'Evaluación General',
    preferredMode: 'schedule',
    contextSummary: '',
    brief: null,
    trainingTopics: [],
  });

  const currentRoute = locationState.route;
  const insightSlug = locationState.insightSlug;

  useEffect(() => {
    if (currentRoute === '/insights' && insightSlug) {
      const canonical = getInsightCanonicalUrl(insightSlug);
      upsertCanonical(canonical);
      upsertMetaTag('property', 'og:url', canonical);
      return;
    }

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
  }, [currentRoute, insightSlug]);

  useEffect(() => {
    const onPopState = () => {
      setLocationState(parseLocation());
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
    setLocationState({ route: normalized, insightSlug: null });
  }, []);

  const navigateToInsight = useCallback((slug: string) => {
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug) return;
    const targetPath = `/insights/${cleanSlug}`;
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setLocationState({ route: '/insights', insightSlug: cleanSlug });
  }, []);

  const applyInsightSeo = useCallback((insight: InsightRecord) => {
    if (typeof document === 'undefined') return;
    const fullTitle = `${insight.title} | Insights Pixaco`;
    const canonicalUrl = `${SITE_URL}/insights/${insight.slug}`;
    document.title = fullTitle;
    upsertMetaTag('name', 'description', insight.summary);
    upsertMetaTag('name', 'robots', 'index, follow');
    upsertMetaTag('property', 'og:type', 'article');
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:description', insight.summary);
    upsertMetaTag('name', 'twitter:title', fullTitle);
    upsertMetaTag('name', 'twitter:description', insight.summary);
    upsertCanonical(canonicalUrl);
    upsertJsonLd(buildInsightStructuredData(insight));
  }, []);

  const applyHomeTestimonialsSeo = useCallback((testimonials: TestimonialRecord[]) => {
    if (typeof document === 'undefined') return;
    upsertJsonLd(buildStructuredData('/', { testimonials }));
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
        insightSlug,
        navigate,
        navigateToInsight,
        leadContext,
        updateLeadContext,
        goToConversion,
        applyInsightSeo,
        applyHomeTestimonialsSeo,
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
