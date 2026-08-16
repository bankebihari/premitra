import {
  BookOpenCheck,
  Calculator,
  CalendarClock,
  FileText,
  History,
  Languages,
  Layers,
  LayoutGrid,
  Library,
  MessageCircle,
  PieChart,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

/**
 * Content files reference icons by name so they stay plain data.
 * This map turns those names back into components.
 */
const registry: Record<string, LucideIcon> = {
  BookOpenCheck,
  Calculator,
  CalendarClock,
  FileText,
  History,
  Languages,
  Layers,
  LayoutGrid,
  Library,
  MessageCircle,
  PieChart,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Target,
  Timer,
  TrendingUp,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = registry[name] ?? Sparkles;
  return <Cmp className={className} />;
}
