import {
  Utensils,
  Car,
  ShoppingBasket,
  Receipt,
  ShoppingBag,
  Film,
  HeartPulse,
  Home,
  MoreHorizontal,
  Coffee,
  Plane,
  BookOpen,
  Gift,
  Dumbbell,
  Smartphone,
  Wrench,
  Tag,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  Utensils,
  Car,
  ShoppingBasket,
  Receipt,
  ShoppingBag,
  Film,
  HeartPulse,
  Home,
  MoreHorizontal,
  Coffee,
  Plane,
  BookOpen,
  Gift,
  Dumbbell,
  Smartphone,
  Wrench,
  Tag,
};

export const AVAILABLE_ICON_NAMES = Object.keys(CATEGORY_ICON_MAP);

export const PRESET_COLORS = [
  '#F97316',
  '#3B82F6',
  '#10B981',
  '#EAB308',
  '#EC4899',
  '#8B5CF6',
  '#EF4444',
  '#06B6D4',
  '#64748B',
  '#14B8A6',
  '#6366F1',
  '#84CC16',
];

interface CategoryIconProps {
  name: string;
  color?: string;
  size?: number;
  className?: string;
}

/**
 * Renders a Lucide icon by string name stored in the database, falling back to Tag.
 */
export function CategoryIcon({ name, color, size = 18, className }: CategoryIconProps) {
  const IconComponent = CATEGORY_ICON_MAP[name] ?? Tag;
  return <IconComponent size={size} style={color ? { color } : undefined} className={className} />;
}
