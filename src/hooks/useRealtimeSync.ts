import { useCallback, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import {
  fetchHazardZonesWithFallback,
  fetchReportsWithFallback,
  normalizeReportRecord,
  syncOfflineQueue,
} from '../services/reportService';
import { supabase } from '../services/supabase';
import { loadVaultMetadata } from '../services/vaultStorage';
import { useReportStore } from '../store/useReportStore';
import { useVaultStore } from '../store/useVaultStore';

export function useRealtimeSync(): { refreshAll: () => Promise<void> } {
  const setReports = useReportStore((s) => s.setReports);
  const upsertReport = useReportStore((s) => s.upsertReport);
  const removeReport = useReportStore((s) => s.removeReport);
  const setHazardZones = useReportStore((s) => s.setHazardZones);
  const setLoading = useReportStore((s) => s.setLoading);
  const setOffline = useReportStore((s) => s.setOffline);
  const setError = useReportStore((s) => s.setError);
  const markConfirmed = useReportStore((s) => s.markConfirmed);

  const setPhotos = useVaultStore((s) => s.setPhotos);
  const setQueue = useVaultStore((s) => s.setQueue);
  const setReady = useVaultStore((s) => s.setReady);
  const setStorageError = useVaultStore((s) => s.setStorageError);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ reports, isOffline }, zones] = await Promise.all([
        fetchReportsWithFallback(),
        fetchHazardZonesWithFallback(),
      ]);
      setReports(reports);
      setHazardZones(zones);
      setOffline(isOffline);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat data laporan. Menampilkan data lokal.'
      );
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, [setError, setHazardZones, setLoading, setOffline, setReports]);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const snapshot = await loadVaultMetadata();
        if (!active) return;
        setPhotos(snapshot.photos);
        setQueue(snapshot.queue);
        setReady(true);
      } catch {
        if (!active) return;
        setStorageError('Gagal membaca arsip Vault lokal.');
        setReady(true);
      }
    })();

    void refreshAll();

    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setOffline(!online || !supabase);
      if (online && supabase) {
        void syncOfflineQueue();
      }
    });

    const channel = supabase
      ? supabase
          .channel('civic-pulse-realtime')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'reports' },
            (payload) => {
              if (payload.eventType === 'DELETE') {
                const oldRecord = payload.old as { id?: string } | null;
                if (oldRecord?.id) {
                  removeReport(oldRecord.id);
                }
                return;
              }
              const nextRecord = normalizeReportRecord(payload.new);
              if (nextRecord?.id) {
                upsertReport(nextRecord);
              }
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'hazard_zones' },
            () => {
              void fetchHazardZonesWithFallback().then((zones) => {
                if (active) setHazardZones(zones);
              });
            }
          )
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'report_confirmations' },
            (payload) => {
              const row = payload.new as { report_id?: string } | null;
              if (row?.report_id) {
                markConfirmed(row.report_id);
              }
            }
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      unsubscribeNetInfo();
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [
    markConfirmed,
    refreshAll,
    removeReport,
    setHazardZones,
    setOffline,
    setPhotos,
    setQueue,
    setReady,
    setStorageError,
    upsertReport,
  ]);

  return { refreshAll };
}
