import { useState } from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  Car,
  Clock,
  Plane,
  ShieldCheck,
  Sun,
  Users,
  Utensils,
  Wifi,
} from 'lucide-react';

export function FacilityIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  switch (name) {
    case 'Car':
      return <Car className={className} />;
    case 'Utensils':
      return <Utensils className={className} />;
    case 'Bell':
      return <Bell className={className} />;
    case 'Clock':
      return <Clock className={className} />;
    case 'Sun':
      return <Sun className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'Plane':
      return <Plane className={className} />;
    case 'Users':
      return <Users className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Wifi':
      return <Wifi className={className} />;
    default:
      return <Building2 className={className} />;
  }
}

export function SafeImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-stone-200 to-stone-300 dark:from-zinc-800 dark:to-zinc-900 text-stone-600 dark:text-stone-400 p-6 text-center ${className}`}
      >
        <Building2 className="w-8 h-8 mb-2 opacity-60" />
        <span className="text-xs font-medium max-w-[20ch]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
