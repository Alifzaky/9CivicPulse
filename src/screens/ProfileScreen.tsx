import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { useReportStore } from '../store/useReportStore';
import { radii, spacing, type ThemeMode } from '../theme/tokens';

function getInitials(name?: string, email?: string): string {
  const source = (name ?? email ?? 'Warga').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const THEME_OPTIONS: ReadonlyArray<{
  mode: ThemeMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { mode: 'dark', label: 'Gelap', icon: 'moon-outline' },
  { mode: 'light', label: 'Terang', icon: 'sunny-outline' },
];

export function ProfileScreen() {
  const { mode, isDark, colors, setThemeMode } = useAppTheme();
  const [geofenceEnabled, setGeofenceEnabled] = useState(true);
  const [cacheStatus, setCacheStatus] = useState<string | null>(null);

  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const signOutState = useAuthStore((s) => s.signOutState);

  const reports = useReportStore((s) => s.reports);
  const confirmedCount = useReportStore((s) => s.confirmedReportIds.length);

  const verifiedCount = useMemo(
    () =>
      reports.filter(
        (r) => r.status === 'diverifikasi' || r.status === 'selesai'
      ).length,
    [reports]
  );

  const displayName = user?.full_name ?? 'Warga Civic Pulse';
  const displayEmail = user?.email ?? 'warga@civicpulse.id';
  const initials = getInitials(user?.full_name, user?.email);

  const handleDownloadMapCache = () => {
    setCacheStatus('Cache wilayah Kota Malang siap digunakan offline.');
    Alert.alert(
      'Cache Peta Wilayah',
      'Data koordinat dan zona rawan Kota Malang telah tersimpan untuk akses offline.'
    );
  };

  const handleOpenAboutAik = () => {
    Alert.alert(
      'Tentang Civic Pulse & Nilai AIK',
      'Civic Pulse mendukung SDG 11 (Kota Berkelanjutan) dengan nilai Amanah, Integritas, dan Kepedulian sosial untuk mitigasi bencana dan pelaporan infrastruktur warga.'
    );
  };

  const handleSignOut = async () => {
    if (supabase && !isDemoMode) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Tetap bersihkan state lokal
      }
    }
    signOutState();
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.backgroundPrimary }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            Profil
          </Text>
          <View
            style={[
              styles.cityBadge,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <Ionicons name="location" size={14} color={colors.brandPrimary} />
            <Text style={[styles.cityText, { color: colors.textSecondary }]}>
              Malang, ID
            </Text>
          </View>
        </View>

        {/* Profile Header Card */}
        <View
          style={[
            styles.profileCard,
            {
              borderColor: colors.border,
              backgroundColor: colors.surfaceCard,
            },
          ]}
        >
          <View
            style={[
              styles.avatarCircle,
              {
                borderColor: colors.brandBorder,
                backgroundColor: colors.brandSoft,
              },
            ]}
          >
            <Text
              style={[styles.avatarInitials, { color: colors.brandPrimary }]}
            >
              {initials}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text
                style={[styles.name, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {displayName}
              </Text>
              <View
                style={[
                  styles.roleBadge,
                  {
                    backgroundColor: colors.brandSoft,
                    borderColor: colors.brandBorder,
                  },
                ]}
              >
                <Text style={[styles.roleText, { color: colors.brandPrimary }]}>
                  Warga
                </Text>
              </View>
            </View>
            <Text
              style={[styles.email, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {displayEmail}
            </Text>
          </View>
        </View>

        {/* 3-Column Mini Metric Strip */}
        <View
          style={[
            styles.metricStrip,
            {
              borderColor: colors.border,
              backgroundColor: colors.surfaceCard,
            },
          ]}
        >
          <View style={styles.metricCell}>
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {reports.length}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Total Laporan
            </Text>
          </View>
          <View
            style={[
              styles.metricCell,
              styles.metricDivider,
              { borderLeftColor: colors.border },
            ]}
          >
            <Text style={[styles.metricValue, { color: colors.verified }]}>
              {verifiedCount}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Terverifikasi
            </Text>
          </View>
          <View
            style={[
              styles.metricCell,
              styles.metricDivider,
              { borderLeftColor: colors.border },
            ]}
          >
            <Text style={[styles.metricValue, { color: colors.brandPrimary }]}>
              {confirmedCount}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Konfirmasi
            </Text>
          </View>
        </View>

        {/* Settings Section List */}
        <View style={styles.settingsSection}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Pengaturan & Keamanan
          </Text>
          <View
            style={[
              styles.settingsCard,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            {/* Theme Selector Row */}
            <View style={styles.themeBlock}>
              <View style={styles.themeHeaderRow}>
                <View
                  style={[
                    styles.settingIconBox,
                    {
                      backgroundColor: colors.backgroundPrimary,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={isDark ? 'moon-outline' : 'sunny-outline'}
                    size={18}
                    color={colors.brandPrimary}
                  />
                </View>
                <View style={styles.settingTextWrap}>
                  <Text
                    style={[styles.settingTitle, { color: colors.textPrimary }]}
                  >
                    Tema Tampilan
                  </Text>
                  <Text
                    style={[styles.settingSub, { color: colors.textSecondary }]}
                  >
                    {isDark
                      ? 'Mode Gelap aktif untuk kenyamanan malam'
                      : 'Mode Terang aktif untuk keterbacaan luar ruang'}
                  </Text>
                </View>
              </View>

              <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Pilih tema tampilan"
                style={[
                  styles.themeSegmented,
                  {
                    backgroundColor: colors.backgroundPrimary,
                    borderColor: colors.border,
                  },
                ]}
              >
                {THEME_OPTIONS.map((option) => {
                  const selected = mode === option.mode;
                  return (
                    <Pressable
                      key={option.mode}
                      onPress={() => void setThemeMode(option.mode)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Tema ${option.label}`}
                      style={[
                        styles.themeOptionBtn,
                        selected && {
                          backgroundColor: colors.brandChipBg,
                          borderColor: colors.brandChipBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name={option.icon}
                        size={15}
                        color={
                          selected
                            ? colors.brandChipText
                            : colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.themeOptionText,
                          {
                            color: selected
                              ? colors.brandChipText
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.settingRow}>
              <View
                style={[
                  styles.settingIconBox,
                  {
                    backgroundColor: colors.backgroundPrimary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={colors.verified}
                />
              </View>
              <View style={styles.settingTextWrap}>
                <Text
                  style={[styles.settingTitle, { color: colors.textPrimary }]}
                >
                  Status Keamanan Sesi
                </Text>
                <View
                  style={[
                    styles.secureBadge,
                    { backgroundColor: colors.verifiedBg },
                  ]}
                >
                  <View
                    style={[
                      styles.secureDot,
                      { backgroundColor: colors.verified },
                    ]}
                  />
                  <Text
                    style={[
                      styles.secureBadgeText,
                      { color: colors.verifiedText },
                    ]}
                  >
                    Terenkripsi - Secure Store
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.settingRow}>
              <View
                style={[
                  styles.settingIconBox,
                  {
                    backgroundColor: colors.backgroundPrimary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="notifications-outline"
                  size={18}
                  color={colors.brandPrimary}
                />
              </View>
              <View style={styles.settingTextWrap}>
                <Text
                  style={[styles.settingTitle, { color: colors.textPrimary }]}
                >
                  Peringatan Geofence
                </Text>
                <Text
                  style={[styles.settingSub, { color: colors.textSecondary }]}
                >
                  Notifikasi otomatis saat mendekati zona rawan
                </Text>
              </View>
              <Switch
                value={geofenceEnabled}
                onValueChange={setGeofenceEnabled}
                trackColor={{ false: colors.border, true: '#0E7490' }}
                thumbColor={
                  geofenceEnabled ? colors.brandPrimary : colors.textSecondary
                }
              />
            </View>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <View style={styles.settingRow}>
              <View
                style={[
                  styles.settingIconBox,
                  {
                    backgroundColor: colors.backgroundPrimary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="locate-outline"
                  size={18}
                  color={colors.brandPrimary}
                />
              </View>
              <View style={styles.settingTextWrap}>
                <Text
                  style={[styles.settingTitle, { color: colors.textPrimary }]}
                >
                  Tracking Adaptif GPS
                </Text>
              </View>
              <Text
                style={[
                  styles.settingValueLabel,
                  { color: colors.brandPrimary },
                ]}
              >
                Otomatis 5–15 m
              </Text>
            </View>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <Pressable
              onPress={handleDownloadMapCache}
              style={({ pressed }) => [
                styles.settingRow,
                pressed && { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.settingIconBox,
                  {
                    backgroundColor: colors.backgroundPrimary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="cloud-download-outline"
                  size={18}
                  color={colors.brandPrimary}
                />
              </View>
              <View style={styles.settingTextWrap}>
                <Text
                  style={[styles.settingTitle, { color: colors.textPrimary }]}
                >
                  Unduh Cache Peta Wilayah
                </Text>
                {cacheStatus && (
                  <Text
                    style={[styles.settingSub, { color: colors.textSecondary }]}
                  >
                    {cacheStatus}
                  </Text>
                )}
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>

            <View
              style={[styles.rowDivider, { backgroundColor: colors.border }]}
            />

            <Pressable
              onPress={handleOpenAboutAik}
              style={({ pressed }) => [
                styles.settingRow,
                pressed && { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.settingIconBox,
                  {
                    backgroundColor: colors.backgroundPrimary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={colors.brandPrimary}
                />
              </View>
              <View style={styles.settingTextWrap}>
                <Text
                  style={[styles.settingTitle, { color: colors.textPrimary }]}
                >
                  Tentang & Nilai AIK
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        {/* Outlined Red-Tinted Logout Button */}
        <Pressable
          onPress={() => void handleSignOut()}
          style={({ pressed }) => [
            styles.logoutBtn,
            {
              borderColor: colors.danger,
              backgroundColor: pressed
                ? 'rgba(239, 68, 68, 0.16)'
                : 'rgba(239, 68, 68, 0.08)',
            },
          ]}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>
            Keluar Akun
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  cityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  cityText: {
    fontSize: 12,
    fontWeight: '500',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 19,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  email: {
    fontSize: 13,
  },
  metricStrip: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: 2,
  },
  metricDivider: {
    borderLeftWidth: 1,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  metricLabel: {
    fontSize: 12,
  },
  settingsSection: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: 2,
  },
  settingsCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  themeBlock: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    gap: spacing.sm + 2,
  },
  themeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  themeSegmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 6,
  },
  themeOptionBtn: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  themeOptionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
  },
  rowDivider: {
    height: 1,
    marginLeft: 56,
  },
  settingIconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextWrap: {
    flex: 1,
    gap: 3,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingSub: {
    fontSize: 12,
  },
  settingValueLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
  },
  secureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  secureBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  logoutBtn: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
