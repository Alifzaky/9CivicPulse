import {
  BehaviorSubject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  of,
  switchMap,
} from 'rxjs';
import { CATEGORY_META, SEVERITY_META } from '../theme/tokens';
import type { Report, ReportFilter } from '../types/report';
import { haversineDistance } from '../utils/spatial';

export interface UserCoordinates {
  latitude: number;
  longitude: number;
}

const DEFAULT_FILTER: ReportFilter = {
  query: '',
  category: 'semua',
  status: 'semua',
  highRiskOnly: false,
  sortBy: 'terdekat',
};

const reportsSubject = new BehaviorSubject<Report[]>([]);
const filterSubject = new BehaviorSubject<ReportFilter>(DEFAULT_FILTER);
const userLocationSubject = new BehaviorSubject<UserCoordinates | null>(null);

export function pushReportsToStream(reports: Report[]): void {
  reportsSubject.next(reports);
}

export function pushFilterToStream(filter: ReportFilter): void {
  filterSubject.next(filter);
}

export function pushUserLocationToStream(coords: UserCoordinates | null): void {
  userLocationSubject.next(coords);
}

function areFiltersEqual(a: ReportFilter, b: ReportFilter): boolean {
  return (
    a.query === b.query &&
    a.category === b.category &&
    a.status === b.status &&
    a.highRiskOnly === b.highRiskOnly &&
    a.sortBy === b.sortBy
  );
}

export function filterAndSortReports(
  reports: Report[],
  filter: ReportFilter,
  userCoords: UserCoordinates | null
): Report[] {
  const normalizedQuery = filter.query.trim().toLocaleLowerCase('id');

  const filtered = reports.filter((report) => {
    if (report.is_draft) return false;
    if (filter.category !== 'semua' && report.category !== filter.category) {
      return false;
    }
    if (filter.status !== 'semua' && report.status !== filter.status) {
      return false;
    }
    if (filter.highRiskOnly && SEVERITY_META[report.severity].rank < 2) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const categoryLabel = CATEGORY_META[report.category].label;
      const haystack =
        `${report.title} ${report.address} ${categoryLabel} ${report.id}`.toLocaleLowerCase(
          'id'
        );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filter.sortBy === 'terdekat' && userCoords) {
      const distA = haversineDistance(
        userCoords.latitude,
        userCoords.longitude,
        a.latitude,
        a.longitude
      );
      const distB = haversineDistance(
        userCoords.latitude,
        userCoords.longitude,
        b.latitude,
        b.longitude
      );
      return distA - distB;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

const debouncedFilter$ = filterSubject.pipe(
  debounceTime(300),
  distinctUntilChanged(areFiltersEqual)
);

/**
 * Pipeline RxJS reaktif untuk pencarian & penyaringan laporan.
 */
export const filteredReports$ = combineLatest([
  reportsSubject,
  debouncedFilter$,
  userLocationSubject,
]).pipe(
  switchMap(([reports, filter, userCoords]) =>
    of(filterAndSortReports(reports, filter, userCoords)).pipe(
      catchError(() => of(reports))
    )
  ),
  catchError(() => of([] as Report[]))
);
