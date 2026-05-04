import type { HabitType, HabitConfig } from '@/lib/types';

export interface HabitPreset {
  name: string;
  icon: string;
  type: HabitType;
  config?: HabitConfig;
}

export const HABIT_PRESETS: HabitPreset[] = [
  { name: 'Gym', icon: 'Dumbbell', type: 'checkbox' },
  { name: 'Wake up', icon: 'Sunrise', type: 'time' },
  { name: 'Bedtime', icon: 'Moon', type: 'time' },
  { name: 'Cold shower', icon: 'Snowflake', type: 'checkbox' },
  { name: 'Meditation', icon: 'Flower', type: 'checkbox' },
  { name: 'Vision review', icon: 'Eye', type: 'checkbox' },
  { name: 'Weight', icon: 'Scale', type: 'number', config: { unit: 'lb' } },
  { name: 'Water', icon: 'GlassWater', type: 'number', config: { unit: 'oz', target: 80 } },
  { name: 'Steps', icon: 'Footprints', type: 'number', config: { unit: 'steps', target: 8000 } },
  { name: 'Reading', icon: 'BookOpen', type: 'number', config: { unit: 'pages' } },
  { name: 'Journal', icon: 'Notebook', type: 'checkbox' },
  { name: 'No phone in bed', icon: 'PhoneOff', type: 'checkbox' },
  { name: 'Sunlight', icon: 'Sun', type: 'checkbox' },
  { name: 'First meal', icon: 'UtensilsCrossed', type: 'time' },
];
