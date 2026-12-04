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

export const FUEL_TYPES = ['petrol', 'methane', 'propane', 'hybrid', 'electric', 'diesel'] as const;

export const TRANSMISSIONS = ['automatic', 'manual', 'cvt', 'robot'] as const;

export const BODY_TYPES = ['sedan', 'crossover', 'suv', 'hatchback', 'minivan', 'pickup', 'coupe'] as const;

export const DRIVETRAINS = ['FWD', 'AWD', 'RWD'] as const;

export const CONDITIONS = ['new', 'excellent', 'good', 'fair'] as const;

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
