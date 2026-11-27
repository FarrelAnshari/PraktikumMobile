import { ParkingArea, ParkingStats, ParkingStatus, VehicleType } from '../types/parking';
import type { ParkingTicket } from '../types/database';

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function formatTanggalWaktu(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateParkingStatistics(areas: ParkingArea[]): ParkingStats {
  if (areas.length === 0) {
    return {
      totalKapasitas: 0,
      totalTerisi: 0,
      totalTersedia: 0,
      rataRataOccupancy: 0,
      areaTerpadat: '-',
    };
  }

  let totalKapasitas = 0;
  let totalTerisi = 0;
  let maxOccupancy = -1;
  let areaTerpadatNama = '-';

  for (const item of areas) {
    totalKapasitas += item.kapasitasTotal;
    totalTerisi += item.slotTerisi;

    const occupancyRate = (item.slotTerisi / item.kapasitasTotal) * 100;
    if (occupancyRate > maxOccupancy) {
      maxOccupancy = occupancyRate;
      areaTerpadatNama = `${item.namaArea} (${Math.round(occupancyRate)}%)`;
    }
  }

  const totalTersedia = Math.max(0, totalKapasitas - totalTerisi);

  const totalPercentage = areas.reduce((accumulator: number, current: ParkingArea) => {
    const rate = current.kapasitasTotal > 0 ? (current.slotTerisi / current.kapasitasTotal) * 100 : 0;
    return accumulator + rate;
  }, 0);

  const rataRataOccupancy = Math.round(totalPercentage / areas.length);

  return {
    totalKapasitas,
    totalTerisi,
    totalTersedia,
    rataRataOccupancy,
    areaTerpadat: areaTerpadatNama,
  };
}

export function groupAreasByVehicleType(areas: ParkingArea[]): Record<VehicleType, ParkingArea[]> {
  const grouped: Record<VehicleType, ParkingArea[]> = {
    Motor: [],
    Mobil: [],
  };

  areas.forEach((area: ParkingArea) => {
    if (area.tipeKendaraan === 'Mobil') {
      grouped.Mobil.push(area);
    } else {
      grouped.Motor.push(area);
    }
  });

  return grouped;
}

export function getTopAvailableAreas(areas: ParkingArea[], limit: number = 5): ParkingArea[] {

  const availableOnly: ParkingArea[] = areas.filter(
    (a: ParkingArea) => a.kapasitasTotal - a.slotTerisi > 0
  );

  availableOnly.sort(
    (a, b) => b.kapasitasTotal - b.slotTerisi - (a.kapasitasTotal - a.slotTerisi)
  );

  const result: ParkingArea[] = [];

  for (let i = 0; i < availableOnly.length && i < limit; i++) {
    result.push(availableOnly[i]);
  }

  return result;
}

/**
 * Merges baseline campus parking area capacity with active Supabase parking tickets
 * so slot occupancy and remaining capacity update dynamically on check-in and checkout.
 */
export function computeDynamicParkingAreas(
  baseAreas: ParkingArea[],
  tickets: ParkingTicket[]
): ParkingArea[] {
  const activeCountByArea = new Map<string, number>();

  for (const ticket of tickets) {
    if (ticket.status === 'Aktif') {
      activeCountByArea.set(
        ticket.area_id,
        (activeCountByArea.get(ticket.area_id) ?? 0) + 1
      );
    }
  }

  return baseAreas.map((area) => {
    const activeCount = activeCountByArea.get(area.id) ?? 0;
    if (activeCount === 0) {
      return area;
    }

    const slotTerisi = Math.min(area.kapasitasTotal, area.slotTerisi + activeCount);
    const ratio = area.kapasitasTotal > 0 ? slotTerisi / area.kapasitasTotal : 0;

    let status: ParkingStatus = 'Tersedia';
    if (slotTerisi >= area.kapasitasTotal || ratio >= 0.9) {
      status = 'Penuh';
    } else if (ratio >= 0.7) {
      status = 'Ramai';
    }

    return {
      ...area,
      slotTerisi,
      status,
    };
  });
}

