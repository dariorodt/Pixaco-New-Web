import { AppRoute, FaqItem } from '../types';
import {
  DEVELOPMENT_FAQS,
  ENGINEERING_FAQS,
  CONSULTING_FAQS,
  TRAINING_FAQS,
} from '../data';

export const SITE_URL = 'https://pixaco.dev';
export const SITE_NAME = 'Pixaco Software Studio';
export const SITE_EMAIL = 'ingenieria@pixaco.dev';
export const OG_IMAGE_URL = `${SITE_URL}/og-pixaco.jpg`;

export interface RouteSeoMetadata {
  route: AppRoute;
  title: string;
  description: string;
  ogType: 'website' | 'article';
  robots: string;
  breadcrumbName: string;
  serviceSchema?: {
    name: string;
    serviceType: string;
    description: string;
    audience: string;
  };
  faqs?: FaqItem[];
}

export const ALL_ROUTES: AppRoute[] = [
  '/',
  '/desarrollo',
  '/ingenieria',
  '/consultoria',
  '/capacitacion',
  '/contacto',
  '/identidad',
  '/admin',
];

export const ROUTE_SEO: Record<AppRoute, RouteSeoMetadata> = {
  '/': {
    route: '/',
    title: 'Pixaco Software Studio | Ingeniería y Desarrollo a Medida',
    description:
      'Firma de ingeniería de software desde Venezuela para Latinoamérica y España: desarrollo a medida, sistemas empresariales, consultoría legacy y capacitación.',
    ogType: 'website',
    robots: 'index, follow',
    breadcrumbName: 'Inicio',
  },
  '/desarrollo': {
    route: '/desarrollo',
    title: 'Desarrollo de Software Web, Móvil y Escritorio | Pixaco',
    description:
      'Construimos MVPs desde cero, rescatamos proyectos iniciados y desarrollamos apps web, móviles y de escritorio nativo con 100% propiedad intelectual del código.',
    ogType: 'website',
    robots: 'index, follow',
    breadcrumbName: 'Desarrollo de Software',
    serviceSchema: {
      name: 'Desarrollo de Software a la Medida',
      serviceType: 'Custom Software Development (Web, Mobile, Native Desktop)',
      description:
        'Construcción de productos digitales desde cero (MVP), rescate técnico de proyectos en marcha y aplicaciones de escritorio nativo conectadas a hardware local.',
      audience: 'Emprendedores, fundadores de startups y empresas en crecimiento',
    },
    faqs: DEVELOPMENT_FAQS,
  },
  '/ingenieria': {
    route: '/ingenieria',
    title: 'Ingeniería de Software Empresarial On-Premise | Pixaco',
    description:
      'Arquitectura empresarial tolerante a fallos, integración con ERPs, telemetría industrial y despliegue On-Premise o Nube Híbrida para operaciones críticas.',
    ogType: 'website',
    robots: 'index, follow',
    breadcrumbName: 'Ingeniería Empresarial',
    serviceSchema: {
      name: 'Ingeniería de Software Empresarial',
      serviceType: 'Enterprise Software Architecture & Systems Integration',
      description:
        'Diseño estructural C4, integración vía APIs con ERPs existentes, sistemas de control operativo y despliegues seguros On-Premise o en Nube Híbrida.',
      audience: 'Empresas con operaciones críticas, múltiples sedes y requerimientos de seguridad',
    },
    faqs: ENGINEERING_FAQS,
  },
  '/consultoria': {
    route: '/consultoria',
    title: 'Consultoría Tecnológica, Legacy y Auditoría TI | Pixaco',
    description:
      'Auditoría de arquitectura, optimización de rendimiento, migración gradual de sistemas legacy (Strangler Fig) y estrategia de IA bajo confidencialidad NDA.',
    ogType: 'website',
    robots: 'index, follow',
    breadcrumbName: 'Consultoría Tecnológica',
    serviceSchema: {
      name: 'Consultoría Tecnológica Estratégica',
      serviceType: 'IT Architecture Consulting & Legacy Modernization',
      description:
        'Auditorías de arquitectura y código, modernización Cloud/On-Premise, migración gradual Strangler Fig de sistemas legacy e integración responsable de IA.',
      audience: 'CTOs, directores de tecnología y líderes de sistemas',
    },
    faqs: CONSULTING_FAQS,
  },
  '/capacitacion': {
    route: '/capacitacion',
    title: 'Capacitación Técnica In-Company para Equipos TI | Pixaco',
    description:
      'Workshops prácticos, mentoría de arquitectura y formación in-company para equipos de ingeniería en desarrollo, QA, CI/CD, infraestructura y bases de datos.',
    ogType: 'website',
    robots: 'index, follow',
    breadcrumbName: 'Capacitación Corporativa',
    serviceSchema: {
      name: 'Capacitación Corporativa de Ingeniería',
      serviceType: 'Corporate Software Engineering Training & Workshops',
      description:
        'Formación práctica in-company, mentoría continua y sesiones ejecutivas en arquitectura limpia, pruebas automatizadas, CI/CD, contenedores y bases de datos.',
      audience: 'Equipos internos de desarrollo, QA, DevOps y líderes técnicos',
    },
    faqs: TRAINING_FAQS,
  },
  '/contacto': {
    route: '/contacto',
    title: 'Agendar Sesión Técnica y Contacto Directo | Pixaco',
    description:
      'Agenda una videollamada o llamada exploratoria con un ingeniero senior de Pixaco Software Studio, o autoriza contacto directo para evaluar tu proyecto.',
    ogType: 'website',
    robots: 'index, follow',
    breadcrumbName: 'Agendar Sesión y Contacto',
  },
  '/identidad': {
    route: '/identidad',
    title: 'Manual de Identidad Visual Corporativa | Pixaco',
    description:
      'Guía oficial de identidad visual, logotipo SVG/PNG, paleta cromática y tipografía corporativa de Pixaco Software Studio para medios digitales e impresos.',
    ogType: 'article',
    robots: 'noindex, follow',
    breadcrumbName: 'Manual de Identidad Visual',
  },
  '/admin': {
    route: '/admin',
    title: 'Backoffice de Leads | Pixaco Software Studio',
    description: 'Consola interna de administración de solicitudes y leads de Pixaco Software Studio.',
    ogType: 'website',
    robots: 'noindex, nofollow',
    breadcrumbName: 'Backoffice',
  },
};

export function getCanonicalUrl(route: AppRoute): string {
  return route === '/' ? `${SITE_URL}/` : `${SITE_URL}${route}`;
}

export function buildStructuredData(route: AppRoute): Record<string, unknown> {
  const meta = ROUTE_SEO[route];
  const canonicalUrl = getCanonicalUrl(route);

  const organizationNode = {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: 'Pixaco Software',
    url: SITE_URL,
    email: SITE_EMAIL,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/brand/pixaco-isotipo.svg`,
    },
    image: OG_IMAGE_URL,
    description:
      'Firma de ingeniería de software, desarrollo de productos digitales a medida, consultoría estratégica y capacitación corporativa con sede en Venezuela y operación remota para Latinoamérica y España.',
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'VE',
    },
    areaServed: [
      { '@type': 'Country', name: 'Venezuela' },
      { '@type': 'Country', name: 'España' },
      { '@type': 'Country', name: 'México' },
      { '@type': 'Country', name: 'Colombia' },
      { '@type': 'Country', name: 'Chile' },
      { '@type': 'Country', name: 'Argentina' },
      { '@type': 'Place', name: 'Latinoamérica' },
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'technical sales',
      email: SITE_EMAIL,
      url: `${SITE_URL}/contacto`,
      availableLanguage: ['es-VE', 'es-ES', 'es'],
    },
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    inLanguage: 'es-VE',
    publisher: { '@id': `${SITE_URL}/#organization` },
  };

  const breadcrumbItems =
    route === '/'
      ? [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Inicio',
            item: `${SITE_URL}/`,
          },
        ]
      : [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Inicio',
            item: `${SITE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: meta.breadcrumbName,
            item: canonicalUrl,
          },
        ];

  const graph: Record<string, unknown>[] = [
    organizationNode,
    websiteNode,
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      inLanguage: 'es-VE',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    },
  ];

  if (meta.serviceSchema) {
    graph.push({
      '@type': 'Service',
      '@id': `${canonicalUrl}#service`,
      name: meta.serviceSchema.name,
      serviceType: meta.serviceSchema.serviceType,
      description: meta.serviceSchema.description,
      url: canonicalUrl,
      provider: { '@id': `${SITE_URL}/#organization` },
      areaServed: ['Venezuela', 'España', 'Latinoamérica'],
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceUrl: `${SITE_URL}/contacto`,
        availableLanguage: ['es-VE', 'es-ES'],
      },
      audience: {
        '@type': 'BusinessAudience',
        audienceType: meta.serviceSchema.audience,
      },
    });
  }

  if (meta.faqs && meta.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: meta.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  if (route === '/contacto') {
    graph.push({
      '@type': 'ContactPage',
      '@id': `${canonicalUrl}#contactpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      mainEntity: { '@id': `${SITE_URL}/#organization` },
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderHeadTagsHtml(route: AppRoute): string {
  const meta = ROUTE_SEO[route];
  const canonicalUrl = getCanonicalUrl(route);
  const jsonLd = JSON.stringify(buildStructuredData(route));

  return [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="icon" type="image/svg+xml" href="/brand/pixaco-isotipo.svg" />`,
    `<link rel="alternate" hreflang="es-VE" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="es-ES" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}" />`,
    `<meta property="og:locale" content="es_VE" />`,
    `<meta property="og:locale:alternate" content="es_ES" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(OG_IMAGE_URL)}" />`,
    `<meta property="og:image:alt" content="Pixaco Software Studio - Ingeniería y Desarrollo de Software" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(OG_IMAGE_URL)}" />`,
    `<script id="pixaco-jsonld" type="application/ld+json">${jsonLd}</script>`,
  ].join('\n    ');
}
