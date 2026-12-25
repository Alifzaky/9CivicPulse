import type { Report } from '../types/report';

export const DEFAULT_MALANG_CENTER = {
  latitude: -7.9524,
  longitude: 112.6143,
  latitudeDelta: 0.035,
  longitudeDelta: 0.035,
} as const;

const now = Date.now();
const minsAgo = (m: number): string => new Date(now - m * 60_000).toISOString();

/**
 * Data contoh untuk fallback saat perangkat offline atau Supabase belum dikonfigurasi.
 * Menggunakan koordinat realistis wilayah Kota Malang sesuai desain Figma.
 */
export const mockReports: Report[] = [
  {
    id: 'CP-84A2F1',
    title: 'Lubang Dalam di Jl. Soekarno-Hatta',
    description:
      'Lubang dalam di lajur kiri tertutup genangan saat hujan dan sulit terlihat oleh pengendara.',
    category: 'jalan_rusak',
    severity: 'tinggi',
    status: 'diverifikasi',
    latitude: -7.9467,
    longitude: 112.6156,
    address: 'Jl. Soekarno-Hatta, Kota Malang',
    watermarked_coords: '-7.9467, 112.6156',
    confirmations_count: 12,
    created_at: minsAgo(28),
    is_synced: true,
  },
  {
    id: 'CP-91B7C4',
    title: 'Genangan di Tepi Sungai Brantas',
    description:
      'Air meluap ke badan jalan setinggi 25 cm setelah hujan deras selama 1 jam.',
    category: 'banjir',
    severity: 'kritis',
    status: 'diproses',
    latitude: -7.9822,
    longitude: 112.6345,
    address: 'Jl. Gatot Subroto, Malang',
    watermarked_coords: '-7.9822, 112.6345',
    confirmations_count: 19,
    created_at: minsAgo(12),
    is_synced: true,
  },
  {
    id: 'CP-73F1D2',
    title: 'Lampu Jalan Padam di Rampal',
    description:
      'Tiga titik penerangan jalan umum mati total sehingga ruas jalan sangat gelap pada malam hari.',
    category: 'lampu_jalan',
    severity: 'sedang',
    status: 'dilaporkan',
    latitude: -7.9735,
    longitude: 112.6367,
    address: 'Jl. Panglima Sudirman, Rampal',
    watermarked_coords: '-7.9735, 112.6367',
    confirmations_count: 7,
    created_at: minsAgo(46),
    is_synced: true,
  },
  {
    id: 'CP-20A4E9',
    title: 'Jalan Berlubang di Kawasan Ijen',
    description:
      'Permukaan aspal terkelupas selebar 1 meter dekat persimpangan Jl. Besar Ijen.',
    category: 'jalan_rusak',
    severity: 'sedang',
    status: 'diverifikasi',
    latitude: -7.9679,
    longitude: 112.6248,
    address: 'Jl. Besar Ijen, Malang',
    watermarked_coords: '-7.9679, 112.6248',
    confirmations_count: 5,
    created_at: minsAgo(75),
    is_synced: true,
  },
  {
    id: 'CP-51D8B3',
    title: 'Trotoar & Bangku Taman Rusak',
    description:
      'Paving trotoar amblas dan bangku taman patah di area pejalan kaki Alun-Alun.',
    category: 'fasilitas_umum',
    severity: 'rendah',
    status: 'selesai',
    latitude: -7.9826,
    longitude: 112.6308,
    address: 'Jl. Kawi, Bareng, Malang',
    watermarked_coords: '-7.9826, 112.6308',
    confirmations_count: 9,
    created_at: minsAgo(140),
    is_synced: true,
  },
  {
    id: 'CP-62E3A7',
    title: 'Saluran Air Meluap Kayutangan',
    description:
      'Drainase tersumbat sampah menyebabkan genangan di trotoar koridor Kayutangan.',
    category: 'banjir',
    severity: 'tinggi',
    status: 'dilaporkan',
    latitude: -7.9772,
    longitude: 112.6301,
    address: 'Jl. Basuki Rahmat, Kayutangan',
    watermarked_coords: '-7.9772, 112.6301',
    confirmations_count: 11,
    created_at: minsAgo(195),
    is_synced: true,
  },
];
