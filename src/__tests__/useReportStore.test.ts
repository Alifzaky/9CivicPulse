import { mockReports } from '../data/mockReports';
import { useReportStore } from '../store/useReportStore';

describe('useReportStore', () => {
  beforeEach(() => {
    useReportStore.setState({
      reports: [],
      hazardZones: [],
      selectedReportId: null,
      isLoading: false,
      isOffline: false,
      error: null,
      confirmedReportIds: [],
    });
  });

  it('mempertahankan kontrak selectReport(id)', () => {
    useReportStore.getState().selectReport('CP-84A2F1');
    expect(useReportStore.getState().selectedReportId).toBe('CP-84A2F1');

    useReportStore.getState().selectReport(null);
    expect(useReportStore.getState().selectedReportId).toBeNull();
  });

  it('melakukan upsert laporan secara idempoten berdasarkan client_local_id', () => {
    const localDraft = {
      ...mockReports[0],
      id: 'local-1',
      client_local_id: 'CID-100',
      is_synced: false,
    };

    useReportStore.getState().addReport(localDraft);
    expect(useReportStore.getState().reports).toHaveLength(1);

    useReportStore.getState().upsertReport({
      ...localDraft,
      id: 'server-uuid-999',
      is_synced: true,
    });

    const reports = useReportStore.getState().reports;
    expect(reports).toHaveLength(1);
    expect(reports[0].id).toBe('server-uuid-999');
    expect(reports[0].is_synced).toBe(true);
  });

  it('menambah konfirmasi warga tanpa duplikasi', () => {
    useReportStore.getState().setReports([mockReports[0]]);
    const initialCount = mockReports[0].confirmations_count;

    useReportStore.getState().markConfirmed(mockReports[0].id);
    useReportStore.getState().markConfirmed(mockReports[0].id);

    expect(useReportStore.getState().reports[0].confirmations_count).toBe(
      initialCount + 1
    );
  });
});
