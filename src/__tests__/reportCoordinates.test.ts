import {
  normalizeHazardZoneRecord,
  normalizeReportRecord,
  mapReportToSupabasePayload,
} from '../services/reportService';
import type { CreateReportInput } from '../types/report';
import { REPORT_STATUS_TRANSITIONS } from '../types/report';

describe('report coordinate normalization', () => {
  it('keeps officer status transitions in the allowed sequence', () => {
    expect(REPORT_STATUS_TRANSITIONS.dilaporkan).toEqual([
      'diverifikasi',
      'ditolak',
    ]);
    expect(REPORT_STATUS_TRANSITIONS.diverifikasi).toEqual([
      'diproses',
      'ditolak',
    ]);
    expect(REPORT_STATUS_TRANSITIONS.diproses).toEqual(['selesai', 'ditolak']);
    expect(REPORT_STATUS_TRANSITIONS.selesai).toEqual([]);
  });

  it('normalizes report coordinates before returning database records', () => {
    expect(
      normalizeReportRecord({
        id: 'report-1',
        title: 'Jalan rusak',
        description: 'Lubang di jalan',
        category: 'jalan_rusak',
        severity: 'sedang',
        status: 'ditolak',
        latitude: '-7.9524',
        longitude: '112.6143',
        address_label: 'Jl. Merdeka',
        watermark_meta: { coords: '-7.9524, 112.6143' },
        created_at: '2026-12-23T00:00:00.000Z',
      })
    ).toMatchObject({
      latitude: -7.9524,
      longitude: 112.6143,
      address: 'Jl. Merdeka',
      watermarked_coords: '-7.9524, 112.6143',
      status: 'ditolak',
      is_synced: true,
    });

    expect(
      normalizeReportRecord({
        id: 'report-2',
        latitude: null,
        longitude: 112.6143,
      })
    ).toBeNull();
  });

  it('maps old queued address fields to an explicit Supabase payload', () => {
    const oldQueuedPayload: CreateReportInput = {
      title: 'Jalan rusak',
      description: 'Lubang di jalan',
      category: 'jalan_rusak',
      severity: 'sedang',
      latitude: -7.9524,
      longitude: 112.6143,
      address: 'Jl. Merdeka',
      local_photo_uri: 'file:///vault/photo.jpg',
      watermarked_coords: '-7.9524, 112.6143',
      is_draft: false,
    };

    const payload = mapReportToSupabasePayload(
      oldQueuedPayload,
      'local-1',
      'user-1',
      null
    );

    expect(payload).toEqual({
      client_local_id: 'local-1',
      user_id: 'user-1',
      title: 'Jalan rusak',
      description: 'Lubang di jalan',
      category: 'jalan_rusak',
      severity: 'sedang',
      status: 'dilaporkan',
      latitude: -7.9524,
      longitude: 112.6143,
      address_label: 'Jl. Merdeka',
      photo_url: null,
      watermark_meta: { coords: '-7.9524, 112.6143' },
      confirmations_count: 0,
    });
    expect(payload).not.toHaveProperty('address');
    expect(payload).not.toHaveProperty('local_photo_uri');
    expect(payload).not.toHaveProperty('is_draft');
    expect(payload).not.toHaveProperty('watermarked_coords');
  });

  it('maps hazard zone center fields and rejects invalid circles', () => {
    expect(
      normalizeHazardZoneRecord({
        id: 'zone-1',
        center_lat: '-7.9408',
        center_lng: '112.6091',
        radius_meters: '350',
      })
    ).toMatchObject({
      latitude: -7.9408,
      longitude: 112.6091,
      radius_meters: 350,
    });

    expect(
      normalizeHazardZoneRecord({
        id: 'zone-2',
        center_lat: -7.9408,
        center_lng: 112.6091,
        radius_meters: 0,
      })
    ).toBeNull();
  });
});
