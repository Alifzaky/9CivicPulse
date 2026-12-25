import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { radii, spacing } from '../theme/tokens';
import type { AuthMode } from '../types/auth';

export function AuthScreen() {
  const { colors } = useAppTheme();
  const [mode, setMode] = useState<AuthMode>('masuk');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const setLoading = useAuthStore((s) => s.setLoading);
  const setError = useAuthStore((s) => s.setError);
  const setSession = useAuthStore((s) => s.setSession);
  const enterDemoMode = useAuthStore((s) => s.enterDemoMode);

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Mohon isi email dan kata sandi terlebih dahulu.');
      return;
    }
    if (mode === 'daftar' && password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }

    if (!supabase) {
      setError(
        'Server Supabase belum dikonfigurasi pada .env. Gunakan Mode Demo untuk melanjutkan.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage(null);

    try {
      if (mode === 'masuk') {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (authError) throw new Error(authError.message);
        if (data.session) {
          setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
            user: {
              id: data.session.user.id,
              email: data.session.user.email ?? trimmedEmail,
              is_demo: false,
            },
          });
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpError) throw new Error(signUpError.message);
        if (data.session) {
          setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
            user: {
              id: data.session.user.id,
              email: data.session.user.email ?? trimmedEmail,
              is_demo: false,
            },
          });
        } else {
          setStatusMessage(
            'Pendaftaran berhasil. Periksa email Anda untuk verifikasi akun.'
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses autentikasi. Coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.backgroundPrimary }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View
              style={[
                styles.sdgPill,
                {
                  borderColor: colors.brandBorder,
                  backgroundColor: colors.brandSoft,
                },
              ]}
            >
              <View
                style={[styles.sdgDot, { backgroundColor: colors.brandPrimary }]}
              />
              <Text style={[styles.sdgText, { color: colors.brandChipText }]}>
                SDG 11 · KOTA BERKELANJUTAN
              </Text>
            </View>

            <View
              style={[
                styles.emblem,
                {
                  borderColor: colors.brandBorder,
                  backgroundColor: colors.brandSoft,
                },
              ]}
            >
              <Ionicons name="pulse" size={40} color={colors.brandPrimary} />
            </View>

            <Text style={[styles.appTitle, { color: colors.textPrimary }]}>
              Civic{' '}
              <Text style={{ color: colors.brandPrimary }}>Pulse</Text>
            </Text>
            <Text style={[styles.appSubtitle, { color: colors.textSecondary }]}>
              Lokasi jelas. Laporan terarah. Komunitas siaga.
            </Text>
          </View>

          <View style={styles.formSection}>
            <View
              style={[
                styles.segmented,
                {
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.border,
                },
              ]}
            >
              {(['masuk', 'daftar'] as const).map((tab) => {
                const active = mode === tab;
                return (
                  <Pressable
                    key={tab}
                    onPress={() => {
                      setMode(tab);
                      setError(null);
                      setStatusMessage(null);
                    }}
                    style={[
                      styles.segmentBtn,
                      active && {
                        backgroundColor: colors.brandChipBg,
                        borderWidth: 1,
                        borderColor: colors.brandChipBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        {
                          color: active
                            ? colors.brandChipText
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {tab === 'masuk' ? 'Masuk' : 'Daftar'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>
                Email
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceCard,
                  },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={colors.textSecondary}
                />
                <TextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    setError(null);
                  }}
                  placeholder="nama@contoh.id"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.input, { color: colors.textPrimary }]}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>
                Kata sandi
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceCard,
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={colors.textSecondary}
                />
                <TextInput
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    setError(null);
                  }}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={[styles.input, { color: colors.textPrimary }]}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityLabel="Tampilkan kata sandi"
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>
              {mode === 'daftar' && (
                <Text
                  style={[styles.helperText, { color: colors.textSecondary }]}
                >
                  Gunakan minimal 8 karakter.
                </Text>
              )}
            </View>

            {error && (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.dangerBg,
                    borderColor: 'rgba(239, 68, 68, 0.4)',
                  },
                ]}
              >
                <Ionicons name="alert-circle" size={16} color={colors.dangerText} />
                <Text style={[styles.errorText, { color: colors.dangerText }]}>
                  {error}
                </Text>
              </View>
            )}

            {statusMessage && (
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: colors.surfaceCard,
                    borderColor: colors.brandBorder,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={colors.brandPrimary}
                />
                <Text style={[styles.infoText, { color: colors.brandChipText }]}>
                  {statusMessage}
                </Text>
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={isLoading}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.brandPrimary },
                isLoading && styles.disabledBtn,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.onBrand} />
              ) : (
                <>
                  <Text
                    style={[styles.primaryBtnText, { color: colors.onBrand }]}
                  >
                    {mode === 'masuk' ? 'Masuk Sekarang' : 'Daftar Sekarang'}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={colors.onBrand}
                  />
                </>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View
                style={[styles.dividerLine, { backgroundColor: colors.border }]}
              />
              <Text
                style={[styles.dividerText, { color: colors.textSecondary }]}
              >
                atau
              </Text>
              <View
                style={[styles.dividerLine, { backgroundColor: colors.border }]}
              />
            </View>

            <Pressable
              onPress={enterDemoMode}
              style={[
                styles.secondaryBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceCard,
                },
              ]}
            >
              <Ionicons
                name="compass-outline"
                size={18}
                color={colors.brandPrimary}
              />
              <Text
                style={[
                  styles.secondaryBtnText,
                  { color: colors.brandPrimary },
                ]}
              >
                Lanjutkan Mode Demo
              </Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <View
              style={[
                styles.secureBadge,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceCard,
                },
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={15}
                color={colors.brandPrimary}
              />
              <Text style={[styles.secureText, { color: colors.textSecondary }]}>
                Sesi dienkripsi di perangkat (Secure Storage)
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  sdgPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    marginBottom: spacing.lg,
  },
  sdgDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sdgText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  emblem: {
    width: 84,
    height: 84,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  appTitle: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  appSubtitle: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 250,
  },
  formSection: {
    gap: spacing.md,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  eyeBtn: {
    padding: 4,
  },
  helperText: {
    fontSize: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  disabledBtn: {
    opacity: 0.7,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
  },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  secureText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
