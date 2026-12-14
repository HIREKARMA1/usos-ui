import { cn } from '@/lib/cn';
import type { ArtId } from './catalog';

const photos: Record<ArtId, string> = {
  saree: '/landing/saree.jpg',
  tshirt: '/landing/tshirt.jpg',
  agarbatti: '/landing/agarbatti.jpg',
  pickle: '/landing/pickle.jpg',
  bluetooth: '/landing/bluetooth.jpg',
  turmeric: '/landing/turmeric.jpg',
  chilli: '/landing/chilli.jpg',
  jeera: '/landing/jeera.jpg',
  detergent: '/landing/detergent.jpg',
  atta: '/landing/atta.jpg',
  sweet: '/landing/sweet.jpg',
};

export function ProductArt({ id, className }: { id: ArtId; className?: string }) {
  return (
    <img
      src={photos[id]}
      alt=""
      className={cn('aspect-square rounded-[1.75rem] object-cover', className)}
    />
  );
}
