export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface CarProps {
  id?: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  fuelType: string;
  transmission: string;
  color: string;
  sold: boolean;
  date: Date;
  synced?: boolean;
  userId?: string;
  version?: number;
  photoPath?: string;
  location?: Location;
}
