import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  NewParkingTicketInput,
  NewUserVehicleInput,
  ParkingTicket,
  UserVehicle,
} from '../types/database';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Koneksi Supabase belum dikonfigurasi. Lengkapi .env lalu restart Expo.'
    );
  }
  return supabase;
}

/**
 * Formats Supabase PostgREST/Postgres errors into actionable Indonesian messages,
 * especially when the user has not yet executed `supabase/schema.sql`.
 */
export function formatSupabaseTableError(error: unknown): string {
  const errObj = error as { code?: string; message?: string; details?: string } | null;
  const rawMessage =
    errObj?.message ||
    (error instanceof Error ? error.message : 'Terjadi kesalahan pada database Supabase.');

  const isMissingTable =
    errObj?.code === '42P01' ||
    errObj?.code === 'PGRST205' ||
    rawMessage.includes('Could not find the table') ||
    rawMessage.includes('does not exist');

  if (isMissingTable) {
    return 'Tabel database belum dibuat di Supabase. Jalankan skrip PraktikumMobile/supabase/schema.sql di SQL Editor Supabase terlebih dahulu.';
  }

  return rawMessage;
}

export async function fetchUserVehicles(): Promise<UserVehicle[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('user_vehicles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }

  return (data ?? []) as UserVehicle[];
}

export async function createUserVehicle(
  userId: string,
  input: NewUserVehicleInput
): Promise<UserVehicle> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('user_vehicles')
    .insert({
      user_id: userId,
      plate_number: input.plate_number.trim().toUpperCase(),
      vehicle_type: input.vehicle_type,
      brand: input.brand.trim(),
      model: input.model.trim(),
      color: input.color.trim() || 'Hitam',
    })
    .select()
    .single();

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }

  return data as UserVehicle;
}

export async function deleteUserVehicle(vehicleId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('user_vehicles')
    .delete()
    .eq('id', vehicleId);

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }
}

export async function fetchParkingTickets(): Promise<ParkingTicket[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('parking_tickets')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }

  return (data ?? []) as ParkingTicket[];
}

export async function createParkingTicket(
  userId: string,
  input: NewParkingTicketInput
): Promise<ParkingTicket> {
  const client = requireSupabase();
  const ticketCode = `PKN-${Date.now().toString().slice(-6)}`;

  const { data, error } = await client
    .from('parking_tickets')
    .insert({
      user_id: userId,
      ticket_code: ticketCode,
      plate_number: input.plate_number.trim().toUpperCase(),
      vehicle_type: input.vehicle_type,
      vehicle_label: input.vehicle_label?.trim() || null,
      area_id: input.area_id,
      area_name: input.area_name,
      status: 'Aktif',
    })
    .select()
    .single();

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }

  return data as ParkingTicket;
}

export async function checkoutParkingTicket(
  ticketId: string
): Promise<ParkingTicket> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('parking_tickets')
    .update({
      status: 'Selesai',
      checked_out_at: new Date().toISOString(),
    })
    .eq('id', ticketId)
    .select()
    .single();

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }

  return data as ParkingTicket;
}

export async function deleteParkingTicket(ticketId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('parking_tickets')
    .delete()
    .eq('id', ticketId);

  if (error) {
    throw new Error(formatSupabaseTableError(error));
  }
}
