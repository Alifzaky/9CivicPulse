import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ReportCard } from '../components/ReportCard';
import { mockReports } from '../data/mockReports';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

describe('ReportCard', () => {
  it('merender judul, alamat, kategori, status, dan jarak Haversine', async () => {
    const onPress = jest.fn();
    const report = mockReports[0];

    const { getByText } = await render(
      <ReportCard report={report} distanceMeters={420} onPress={onPress} />
    );

    expect(getByText(report.title)).toBeTruthy();
    expect(getByText(report.address)).toBeTruthy();
    expect(getByText('Jalan Rusak')).toBeTruthy();
    expect(getByText('Diverifikasi')).toBeTruthy();
    expect(getByText('420 m')).toBeTruthy();

    fireEvent.press(getByText(report.title));
    expect(onPress).toHaveBeenCalledWith(report);
  });
});
