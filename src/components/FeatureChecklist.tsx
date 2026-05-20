import { CheckCircle2 } from 'lucide-react';
import Card from './Card';

type FeatureChecklistProps = {
  title: string;
  kicker: string;
  items: string[];
  description?: string;
};

export default function FeatureChecklist({
  title,
  kicker,
  items,
  description
}: FeatureChecklistProps) {
  return (
    <Card>
      <p className="section-kicker">{kicker}</p>
      <h2 className="section-title">{title}</h2>
      {description ? <p className="mt-3 max-w-2xl text-sm text-engine-muted">{description}</p> : null}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item} className="flex items-center gap-3 rounded-lg border border-white/10 bg-engine-card/70 p-4">
            <CheckCircle2 size={18} className="shrink-0 text-green-300" />
            <span className="text-sm font-medium text-slate-100">{item}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
