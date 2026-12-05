export type AppRoute =
  | '/'
  | '/desarrollo'
  | '/ingenieria'
  | '/consultoria'
  | '/capacitacion'
  | '/contacto'
  | '/identidad'
  | '/admin';

export type ServiceFocus =
  | 'Desarrollo de Software'
  | 'Ingeniería Empresarial'
  | 'Consultoría Tecnológica'
  | 'Capacitación Corporativa'
  | 'Evaluación General';

export type PlatformType = 'desktop' | 'mobile' | 'web';

export interface TechArgument {
  title: string;
  badge: string;
  pitch: string;
  diff: string;
}

export interface DecisionRow {
  goal: string;
  tech: string;
  badge: 'Híbrida' | 'Nativa' | 'Web' | 'Escritorio';
  pitch: string;
}

export interface ClientArchetype {
  id: string;
  profile: string;
  stage: string;
  situation: string;
  riskToAvoid: string;
  howWeHelp: string;
  recommendedPath: string;
}

export interface Pillar {
  id: string;
  title: string;
  description: string;
  icon: string;
  benefits: string[];
}

export interface VerticalSolution {
  category: string;
  title: string;
  description: string;
  features: string[];
}

export interface ConsultingLine {
  id: string;
  title: string;
  challenge: string;
  solution: string;
  scope: string[];
}

export interface DeliverableItem {
  phase: string;
  title: string;
  description: string;
  artifact: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface TrainingTopicCategory {
  category: string;
  description: string;
  audience: string;
  topics: string[];
}

export interface DiscoveryBrief {
  startingPoint: string;
  constraints: string[];
  urgency: string;
  notes: string;
  recommendedSpecialists: string[];
  sessionAgenda: string[];
}

export interface LeadContextData {
  sourceRoute: AppRoute;
  serviceFocus: ServiceFocus;
  preferredMode: 'schedule' | 'contact';
  contextSummary: string;
  brief?: DiscoveryBrief | null;
  trainingTopics?: string[];
}

export type LeadStatus =
  | 'nuevo'
  | 'en_revision'
  | 'agendado'
  | 'propuesta'
  | 'cerrado'
  | 'descartado';

export interface LeadNoteRecord {
  id: number;
  leadId: number;
  author: string;
  note: string;
  createdAt: string;
}

export interface LeadStructuredContext {
  brief?: DiscoveryBrief | null;
  trainingTopics?: string[];
}

export interface LeadRecord {
  id: number;
  referenceCode: string;
  mode: 'schedule' | 'contact';
  serviceFocus: ServiceFocus;
  sourceRoute: string;
  preferredDay: string | null;
  preferredSlot: string | null;
  timezone: string | null;
  channel: 'meet' | 'phone' | 'whatsapp' | null;
  name: string;
  role: string | null;
  company: string | null;
  email: string;
  phone: string | null;
  message: string | null;
  contextSummary: string | null;
  context: LeadStructuredContext | null;
  authorizedAt: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
  notesCount?: number;
  notes?: LeadNoteRecord[];
}

export interface LeadStats {
  total: number;
  nuevos: number;
  agendados: number;
  conBrief: number;
}
