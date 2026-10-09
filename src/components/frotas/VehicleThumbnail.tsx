import { Car } from 'lucide-react';
import carImage from '@/assets/vehicles/car-3d.png';
import truckImage from '@/assets/vehicles/truck-3d.png';
import motorcycleImage from '@/assets/vehicles/motorcycle-3d.png';
import { getVehicleIllustrationKind } from '@/utils/vehicleIllustration';

const images = { car: carImage, truck: truckImage, motorcycle: motorcycleImage };

export function VehicleThumbnail({ categoria }: { categoria?: string }) {
  const kind = getVehicleIllustrationKind(categoria);
  return (
    <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/5 p-1">
      {kind ? (
        <img src={images[kind]} alt="" loading="lazy" width={36} height={36} className="h-9 w-9 object-contain" />
      ) : (
        <Car className="h-5 w-5 text-muted-foreground" />
      )}
    </span>
  );
}