import {
  Alarm,
  AppleLogo,
  Avocado,
  Barbell,
  Bathtub,
  Bed,
  BellSlash,
  Bicycle,
  Book,
  BookOpen,
  Bookmark,
  Brain,
  Briefcase,
  CalendarCheck,
  Camera,
  Carrot,
  Check,
  Circle,
  CircleDashed,
  Clock,
  Code,
  Coffee,
  CookingPot,
  CurrencyDollar,
  Eye,
  Flame,
  Flower,
  Footprints,
  ForkKnife,
  GameController,
  Gift,
  Headphones,
  Heart,
  Heartbeat,
  House,
  Leaf,
  Lightbulb,
  Medal,
  Microphone,
  Moon,
  MusicNote,
  Notebook,
  Palette,
  Pencil,
  Phone,
  PhoneSlash,
  PiggyBank,
  Pill,
  Plant,
  PushPin,
  Scales,
  ShoppingBag,
  Smiley,
  Sneaker,
  Snowflake,
  Sparkle,
  Square,
  Star,
  Sun,
  SunHorizon,
  Tag,
  Target,
  Television,
  ThumbsUp,
  Tree,
  Trophy,
  WifiSlash,
  Wind,
  PersonSimpleRun,
} from '@phosphor-icons/react';
import type { Icon, IconWeight } from '@phosphor-icons/react';
import { createElement } from 'react';

// Stable, user-facing icon names. These are stored in the database,
// so don't rename existing entries — add new ones at the bottom.
export const HABIT_ICON_NAMES: string[] = [
  // Health & body
  'Dumbbell', 'Bike', 'Footprints', 'Running', 'Activity', 'HeartPulse',
  'Scale', 'Apple', 'Carrot', 'Avocado', 'Coffee', 'Pill',
  // Mind & focus
  'Brain', 'Flower', 'Notebook', 'BookOpen', 'PenLine', 'Lightbulb',
  'Target', 'Eye', 'Sparkles', 'Smile',
  // Time & day
  'Sun', 'Sunrise', 'Moon', 'Star', 'Clock', 'AlarmClock', 'CalendarCheck',
  // Home & habits
  'Bed', 'Home', 'Bath', 'Snowflake', 'Wind', 'Leaf', 'Sprout', 'TreePine',
  'UtensilsCrossed', 'CookingPot',
  // Devices & avoidance
  'PhoneOff', 'Phone', 'Tv', 'Gamepad2', 'WifiOff', 'BellOff',
  // Work & creation
  'Briefcase', 'Code', 'Music', 'Camera', 'Palette', 'Mic', 'Headphones',
  // Finance / misc
  'DollarSign', 'PiggyBank', 'ShoppingBag', 'Gift', 'Heart', 'Flame',
  // Generic
  'Check', 'Circle', 'CircleDashed', 'Square', 'Award', 'Trophy', 'ThumbsUp',
  'Bookmark', 'Tag', 'Pin',
];

const DEDUPED = Array.from(new Set(HABIT_ICON_NAMES));

// Map user-facing names → Phosphor icon component.
const ICON_MAP: Record<string, Icon> = {
  Activity: Heartbeat,
  AlarmClock: Alarm,
  Apple: AppleLogo,
  Avocado: Avocado,
  Award: Medal,
  Bath: Bathtub,
  Bed: Bed,
  BellOff: BellSlash,
  Bike: Bicycle,
  Book: Book,
  BookOpen: BookOpen,
  Bookmark: Bookmark,
  Brain: Brain,
  Briefcase: Briefcase,
  CalendarCheck: CalendarCheck,
  Camera: Camera,
  Carrot: Carrot,
  Check: Check,
  Circle: Circle,
  CircleDashed: CircleDashed,
  Clock: Clock,
  Code: Code,
  Coffee: Coffee,
  CookingPot: CookingPot,
  DollarSign: CurrencyDollar,
  Dumbbell: Barbell,
  Eye: Eye,
  Flame: Flame,
  Flower: Flower,
  Footprints: Footprints,
  Gamepad2: GameController,
  Gift: Gift,
  Headphones: Headphones,
  Heart: Heart,
  HeartPulse: Heartbeat,
  Home: House,
  Leaf: Leaf,
  Lightbulb: Lightbulb,
  Mic: Microphone,
  Moon: Moon,
  Music: MusicNote,
  Notebook: Notebook,
  Palette: Palette,
  PenLine: Pencil,
  Phone: Phone,
  PhoneOff: PhoneSlash,
  PiggyBank: PiggyBank,
  Pill: Pill,
  Pin: PushPin,
  Running: PersonSimpleRun,
  Scale: Scales,
  ShoppingBag: ShoppingBag,
  Smile: Smiley,
  Sneaker: Sneaker,
  Snowflake: Snowflake,
  Sparkles: Sparkle,
  Sprout: Plant,
  Square: Square,
  Star: Star,
  Sun: Sun,
  Sunrise: SunHorizon,
  Sunset: SunHorizon,
  Tag: Tag,
  Target: Target,
  ThumbsUp: ThumbsUp,
  TreePine: Tree,
  Trophy: Trophy,
  Tv: Television,
  UtensilsCrossed: ForkKnife,
  WifiOff: WifiSlash,
  Wind: Wind,
};

export function getHabitIconComponent(name: string): Icon {
  return ICON_MAP[name] ?? CircleDashed;
}

// Translate a Lucide-style strokeWidth into the closest Phosphor weight,
// so existing call sites keep working without changes.
function strokeToWeight(strokeWidth: number | string | undefined): IconWeight {
  if (strokeWidth == null) return 'light';
  const n = typeof strokeWidth === 'string' ? parseFloat(strokeWidth) : strokeWidth;
  if (!Number.isFinite(n)) return 'light';
  if (n <= 1) return 'thin';
  if (n <= 1.5) return 'light';
  if (n <= 2) return 'regular';
  return 'bold';
}

type PhosphorIconBaseProps = React.ComponentProps<Icon>;

export function HabitIcon({
  name,
  strokeWidth,
  weight,
  ...props
}: {
  name: string;
  strokeWidth?: number | string;
} & PhosphorIconBaseProps) {
  const Cmp = getHabitIconComponent(name);
  const finalWeight = weight ?? strokeToWeight(strokeWidth);
  return createElement(Cmp, { ...props, weight: finalWeight });
}

export const HABIT_ICONS = DEDUPED;
