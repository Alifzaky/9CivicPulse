import { useEffect, useState } from 'react';
import {
  filteredReports$,
  pushFilterToStream,
  pushReportsToStream,
  pushUserLocationToStream,
  type UserCoordinates,
} from '../services/reportStream';
import { useReportStore } from '../store/useReportStore';
import type { Report } from '../types/report';

export function useReportSearch(userLocation: UserCoordinates | null): Report[] {
  const reports = useReportStore((s) => s.reports);
  const filter = useReportStore((s) => s.filter);
  const [filtered, setFiltered] = useState<Report[]>(reports);

  useEffect(() => {
    const subscription = filteredReports$.subscribe({
      next: (nextReports) => setFiltered(nextReports),
      error: () => setFiltered(reports),
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    pushReportsToStream(reports);
  }, [reports]);

  useEffect(() => {
    pushFilterToStream(filter);
  }, [filter]);

  useEffect(() => {
    pushUserLocationToStream(userLocation);
  }, [userLocation]);

  return filtered;
}
