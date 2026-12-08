import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  InsightRecord,
  ProjectRecord,
  PublicContentPayload,
  TestimonialRecord,
} from '../types';

interface PublicContentContextValue {
  testimonials: TestimonialRecord[];
  insights: InsightRecord[];
  projects: ProjectRecord[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
}

const PublicContentContext = createContext<PublicContentContextValue | null>(null);

export function PublicContentProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PublicContentPayload>({
    testimonials: [],
    insights: [],
    projects: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchContent = useCallback(async () => {
    if (typeof window === 'undefined') return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/content/public');
      if (!res.ok) {
        setError('No fue posible cargar el contenido editorial en este momento.');
        return;
      }
      const payload = (await res.json()) as Partial<PublicContentPayload>;
      setData({
        testimonials: Array.isArray(payload.testimonials) ? payload.testimonials : [],
        insights: Array.isArray(payload.insights) ? payload.insights : [],
        projects: Array.isArray(payload.projects) ? payload.projects : [],
      });
    } catch {
      setError('Error de conexión al consultar publicaciones y proyectos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchContent();
  }, [fetchContent]);

  return (
    <PublicContentContext.Provider
      value={{
        testimonials: data.testimonials,
        insights: data.insights,
        projects: data.projects,
        loading,
        error,
        refresh: fetchContent,
      }}
    >
      {children}
    </PublicContentContext.Provider>
  );
}

export function usePublicContent() {
  const ctx = useContext(PublicContentContext);
  if (!ctx) {
    throw new Error('usePublicContent must be used within PublicContentProvider');
  }
  return ctx;
}
