import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { AuthScreen } from '../screens/AuthScreen';
import { CreateReportScreen } from '../screens/CreateReportScreen';
import { MapScreen } from '../screens/MapScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ReportsFeedScreen } from '../screens/ReportsFeedScreen';
import { VaultScreen } from '../screens/VaultScreen';
import { fetchProfileRole } from '../services/profileService';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/useAuthStore';

export type MainTabParamList = {
  Peta: undefined;
  Laporan: undefined;
  Vault: undefined;
  Profil: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  MainTabs: undefined;
  CreateReport: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  useRealtimeSync();
  const { colors } = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surfaceCard,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.brandPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'compass-outline';
          if (route.name === 'Peta') iconName = 'compass-outline';
          else if (route.name === 'Laporan') iconName = 'document-text-outline';
          else if (route.name === 'Vault') iconName = 'archive-outline';
          else if (route.name === 'Profil') iconName = 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Peta" component={MapScreen} />
      <Tab.Screen name="Laporan" component={ReportsFeedScreen} />
      <Tab.Screen name="Vault" component={VaultScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { isDark, colors } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const setSession = useAuthStore((s) => s.setSession);
  const setUserRole = useAuthStore((s) => s.setUserRole);
  const setInitialized = useAuthStore((s) => s.setInitialized);

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.backgroundPrimary,
        card: colors.surfaceCard,
        text: colors.textPrimary,
        border: colors.border,
        primary: colors.brandPrimary,
      },
    };
  }, [colors, isDark]);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      if (!supabase) {
        if (active) setInitialized(true);
        return;
      }

      try {
        const { data } = await supabase.auth.getSession();
        if (active && data.session) {
          setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
            user: {
              id: data.session.user.id,
              email: data.session.user.email ?? '',
              is_demo: false,
            },
          });
        }
      } catch {
        // Abaikan error pemulihan sesi dan arahkan ke AuthScreen
      } finally {
        if (active) setInitialized(true);
      }
    };

    void restoreSession();

    const authListener = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) {
        setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          expires_at: session.expires_at,
          user: {
            id: session.user.id,
            email: session.user.email ?? '',
            is_demo: false,
          },
        });
      }
    });

    return () => {
      active = false;
      authListener?.data.subscription.unsubscribe();
    };
  }, [setInitialized, setSession]);

  useEffect(() => {
    if (!user || user.is_demo) return;

    let active = true;
    void fetchProfileRole(user.id).then((role) => {
      if (active) setUserRole(user.id, role);
    });

    return () => {
      active = false;
    };
  }, [setUserRole, user?.id, user?.is_demo]);

  if (!isInitialized) {
    return (
      <View
        style={[styles.splash, { backgroundColor: colors.backgroundPrimary }]}
      >
        <ActivityIndicator size="large" color={colors.brandPrimary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen
              name="CreateReport"
              component={CreateReportScreen}
              options={{ presentation: 'modal' }}
            />
          </>
        ) : (
          <Stack.Screen name="Auth" component={AuthScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
