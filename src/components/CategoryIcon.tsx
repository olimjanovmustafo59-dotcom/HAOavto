import { Bike, Bus, Car, Tractor, Truck, Zap } from 'lucide-react';

export function CategoryIcon({ icon, className = 'w-4 h-4' }: { icon: string; className?: string }) {
  switch (icon) {
    case 'tractor':
      return <Tractor className={className} />;
    case 'bike':
      return <Bike className={className} />;
    case 'truck':
      return <Truck className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'zap':
      return <Zap className={className} />;
    default:
      return <Car className={className} />;
  }
}
