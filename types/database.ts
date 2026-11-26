import type { VehicleType } from './parking';

export type { VehicleType };

export interface UserVehicle {
  id: string;
  user_id: string;
  plate_number: string;
  vehicle_type: VehicleType;
  brand: string;
  model: string;
  color: string;
  created_at: string;
}

export interface NewUserVehicleInput {
  plate_number: string;
  vehicle_type: VehicleType;
  brand: string;
  model: string;
  color: string;
}

export type TicketStatus = 'Aktif' | 'Selesai';

export interface ParkingTicket {
  id: string;
  user_id: string;
  ticket_code: string;
  plate_number: string;
  vehicle_type: VehicleType;
  vehicle_label: string | null;
  area_id: string;
  area_name: string;
  status: TicketStatus;
  checked_in_at: string;
  checked_out_at: string | null;
  created_at: string;
}

export interface NewParkingTicketInput {
  plate_number: string;
  vehicle_type: VehicleType;
  vehicle_label?: string | null;
  area_id: string;
  area_name: string;
}

export interface VehiclePreset {
  id: string;
  vehicle_type: VehicleType;
  brand: string;
  model: string;
  defaultColor: string;
}

export const INDONESIAN_VEHICLE_PRESETS: VehiclePreset[] = [
  {
    id: 'vario-160',
    vehicle_type: 'Motor',
    brand: 'Honda',
    model: 'Vario 160',
    defaultColor: 'Hitam Doff',
  },
  {
    id: 'nmax-155',
    vehicle_type: 'Motor',
    brand: 'Yamaha',
    model: 'NMAX 155',
    defaultColor: 'Abu-abu Matte',
  },
  {
    id: 'beat-street',
    vehicle_type: 'Motor',
    brand: 'Honda',
    model: 'BeAT Street',
    defaultColor: 'Perak',
  },
  {
    id: 'aerox-155',
    vehicle_type: 'Motor',
    brand: 'Yamaha',
    model: 'Aerox 155',
    defaultColor: 'Biru Tua',
  },
  {
    id: 'satria-f150',
    vehicle_type: 'Motor',
    brand: 'Suzuki',
    model: 'Satria F150',
    defaultColor: 'Merah Marun',
  },
  {
    id: 'avanza-g',
    vehicle_type: 'Mobil',
    brand: 'Toyota',
    model: 'Avanza 1.5 G',
    defaultColor: 'Putih Mutiara',
  },
  {
    id: 'brio-satya',
    vehicle_type: 'Mobil',
    brand: 'Honda',
    model: 'Brio Satya E',
    defaultColor: 'Kuning Ochre',
  },
  {
    id: 'sigra-r',
    vehicle_type: 'Mobil',
    brand: 'Daihatsu',
    model: 'Sigra R Deluxe',
    defaultColor: 'Perak Metalik',
  },
  {
    id: 'xpander-exceed',
    vehicle_type: 'Mobil',
    brand: 'Mitsubishi',
    model: 'Xpander Exceed',
    defaultColor: 'Abu-abu Grafit',
  },
  {
    id: 'innova-zenix',
    vehicle_type: 'Mobil',
    brand: 'Toyota',
    model: 'Innova Zenix',
    defaultColor: 'Hitam',
  },
];
