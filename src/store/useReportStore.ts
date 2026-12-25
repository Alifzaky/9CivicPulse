import { create } from 'zustand';
import type { Report, ReportFilter } from '../types/report';
import type { HazardZone } from '../types/zone';

interface ReportState {
  reports: Report[];
  hazardZones: HazardZone[];
  selectedReportId: string | null;
  isLoading: boolean;
  isOffline: boolean;
  error: string | null;
  filter: ReportFilter;
  confirmedReportIds: string[];

  /**
   * Memilih atau membatalkan pilihan laporan aktif (Kontrak Week 9).
   */
  selectReport: (id: string | null) => void;
  setReports: (reports: Report[]) => void;
  addReport: (report: Report) => void;
  upsertReport: (report: Report) => void;
  removeReport: (id: string) => void;
  setHazardZones: (zones: HazardZone[]) => void;
  setFilter: (partial: Partial<ReportFilter>) => void;
  resetFilter: () => void;
  setLoading: (loading: boolean) => void;
  setOffline: (offline: boolean) => void;
  setError: (error: string | null) => void;
  markConfirmed: (id: string) => void;
}

const DEFAULT_FILTER: ReportFilter = {
  query: '',
  category: 'semua',
  status: 'semua',
  highRiskOnly: false,
  sortBy: 'terdekat',
};

export const useReportStore = create<ReportState>((set) => ({
  reports: [],
  hazardZones: [],
  selectedReportId: null,
  isLoading: false,
  isOffline: false,
  error: null,
  filter: DEFAULT_FILTER,
  confirmedReportIds: [],

  selectReport: (id) => set({ selectedReportId: id }),

  setReports: (reports) => set({ reports }),

  addReport: (report) =>
    set((state) => {
      const exists = state.reports.some(
        (item) =>
          item.id === report.id ||
          (report.client_local_id !== undefined &&
            item.client_local_id === report.client_local_id)
      );
      if (exists) {
        return {
          reports: state.reports.map((item) =>
            item.id === report.id ||
            (report.client_local_id !== undefined &&
              item.client_local_id === report.client_local_id)
              ? { ...item, ...report }
              : item
          ),
        };
      }
      return { reports: [report, ...state.reports] };
    }),

  upsertReport: (report) =>
    set((state) => {
      const index = state.reports.findIndex(
        (item) =>
          item.id === report.id ||
          (report.client_local_id !== undefined &&
            item.client_local_id === report.client_local_id)
      );
      if (index === -1) {
        return { reports: [report, ...state.reports] };
      }
      const next = [...state.reports];
      next[index] = { ...next[index], ...report };
      return { reports: next };
    }),

  removeReport: (id) =>
    set((state) => ({
      reports: state.reports.filter((item) => item.id !== id),
      selectedReportId: state.selectedReportId === id ? null : state.selectedReportId,
    })),

  setHazardZones: (hazardZones) => set({ hazardZones }),

  setFilter: (partial) =>
    set((state) => ({
      filter: { ...state.filter, ...partial },
    })),

  resetFilter: () => set({ filter: DEFAULT_FILTER }),

  setLoading: (isLoading) => set({ isLoading }),
  setOffline: (isOffline) => set({ isOffline }),
  setError: (error) => set({ error }),

  markConfirmed: (id) =>
    set((state) => {
      if (state.confirmedReportIds.includes(id)) {
        return state;
      }
      return {
        confirmedReportIds: [...state.confirmedReportIds, id],
        reports: state.reports.map((item) =>
          item.id === id
            ? { ...item, confirmations_count: item.confirmations_count + 1 }
            : item
        ),
      };
    }),
}));
