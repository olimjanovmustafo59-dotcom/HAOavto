import { BodyPartKey } from '../types';

export const UZBEKISTAN_REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Samarqand',
  'Buxoro',
  'Andijon',
  "Farg'ona",
  'Namangan',
  'Navoiy',
  'Xorazm',
  'Qashqadaryo',
  'Surxondaryo',
  'Jizzax',
  'Sirdaryo',
  "Qoraqalpog'iston",
] as const;

export const FUEL_TYPES = ['petrol', 'gas', 'propane', 'methane', 'diesel', 'hybrid', 'electric'] as const;

export const TRANSMISSIONS = ['manual', 'automatic', 'cvt', 'robot'] as const;

export const BODY_TYPES = ['sedan', 'crossover', 'suv', 'hatchback', 'minivan', 'pickup', 'coupe'] as const;

export const DRIVETRAINS = ['FWD', 'AWD', 'RWD'] as const;

export const CONDITIONS = ['new', 'excellent', 'good', 'fair'] as const;

export const ENGINE_CAPACITIES = [
  '0.8 L',
  '1.0 L',
  '1.2 L',
  '1.4 L',
  '1.5 L',
  '1.6 L',
  '1.8 L',
  '2.0 L',
  '2.4 L',
  '2.5 L',
  '3.0 L',
  '3.5 L',
  '4.0 L+',
] as const;

export const BODY_PART_KEYS: BodyPartKey[] = [
  'front_hood',
  'roof',
  'front_left_fender',
  'front_right_fender',
  'rear_left_fender',
  'rear_right_fender',
  'front_left_door',
  'front_right_door',
  'rear_left_door',
  'rear_right_door',
  'front_bumper',
  'rear_bumper',
  'trunk_lid',
];

export const INTERIOR_EQUIPMENT_OPTIONS = [
  'climate_control',
  'leather_seats',
  'heated_seats',
  'sunroof',
  'cruise_control',
  'camera_360',
  'carplay_android',
  'keyless_start',
  'parking_sensors',
  'premium_audio',
] as const;

export const PHOTO_SLOTS_PASSENGER = [
  { key: 'front', required: true },
  { key: 'rear', required: true },
  { key: 'left', required: true },
  { key: 'right', required: true },
  { key: 'interior', required: true },
  { key: 'dashboard', required: true },
  { key: 'engine', required: true },
  { key: 'damage', required: false },
] as const;

export const CAR_COLORS: { key: string; hex: string }[] = [
  { key: 'white', hex: '#F1F5F9' },
  { key: 'black', hex: '#1E293B' },
  { key: 'silver', hex: '#CBD5E1' },
  { key: 'gray', hex: '#64748B' },
  { key: 'blue', hex: '#1D4ED8' },
  { key: 'red', hex: '#B91C1C' },
  { key: 'green', hex: '#15803D' },
  { key: 'brown', hex: '#78350F' },
];

export const YEARS_LIST = Array.from({ length: 30 }, (_, i) => 2026 - i);
