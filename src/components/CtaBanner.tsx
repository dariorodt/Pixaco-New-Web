import { Calendar, PhoneCall, ArrowRight } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { ServiceFocus } from '../types';

interface CtaBannerProps {
  eyebrow?: string;
  title: string;
  description: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  serviceFocus: ServiceFocus;
  contextSummary?: string;
}

export default function CtaBanner({
  eyebrow,
  title,
  description,
  primaryLabel = 'Agendar sesión exploratoria',
  secondaryLabel = 'Autorizar contacto directo',
  serviceFocus,
  contextSummary,
}: CtaBannerProps) {
  const { goToConversion } = useNavigation();

  return (
    <div className="rounded-2xl bg-brand-card border border-brand-border p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
      <div className="max-w-2xl space-y-2.5">
        {eyebrow && (
          <span className="font-mono text-xs text-brand-primary font-semibold tracking-wide block">
            {eyebrow}
          </span>
        )}
        <h3 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight text-balance">
          {title}
        </h3>
        <p className="font-sans text-sm sm:text-base text-gray-300 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
        <button
          onClick={() =>
            goToConversion({
              serviceFocus,
              preferredMode: 'schedule',
              contextSummary,
            })
          }
          className="px-6 py-3.5 rounded-xl font-display text-sm font-semibold text-white bg-gradient-to-r from-brand-primary to-brand-secondary hover:brightness-110 transition-all shadow-lg shadow-brand-primary/20 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Calendar className="w-4 h-4" />
          <span>{primaryLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() =>
            goToConversion({
              serviceFocus,
              preferredMode: 'contact',
              contextSummary,
            })
          }
          className="px-5 py-3.5 rounded-xl font-display text-sm font-semibold text-gray-200 bg-brand-dark border border-brand-border hover:border-brand-primary/60 hover:text-white transition-all cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <PhoneCall className="w-4 h-4 text-brand-primary" />
          <span>{secondaryLabel}</span>
        </button>
      </div>
    </div>
  );
}
