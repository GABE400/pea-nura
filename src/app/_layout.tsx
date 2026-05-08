import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import React, { useEffect } from 'react';
import { useColorScheme, View, Platform, ActivityIndicator } from 'react-native';
import { Tabs, router, useSegments } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Colors } from '@/constants/theme';
import { GlassView } from '@/components/GlassView';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { initializeLocalDb } from '@/db';

function Navigation() {
  const { user, isLoading, isOnboarded } = useAuth();
  const segments = useSegments();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';
    const inOnboarding = segments[0] === 'onboarding';

    if (!isOnboarded && !inOnboarding) {
      router.replace('/onboarding');
    } else if (isOnboarded && !user && !inAuthGroup) {
      router.replace('/auth');
    } else if (user && (inAuthGroup || inOnboarding)) {
      router.replace('/');
    }
  }, [user, segments, isLoading, isOnboarded]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const hideTabs = !user || segments[0] === 'onboarding' || segments[0] === 'auth';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          position: 'absolute',
          borderTopWidth: 0,
          elevation: 0,
          height: Platform.OS === 'ios' ? 85 : 70, // Standard height
          backgroundColor: 'transparent',
          display: hideTabs ? 'none' : 'flex', 
        },
        tabBarBackground: () => (
          <GlassView 
            style={{ 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0, 
              borderTopWidth: 1,
              borderColor: 'rgba(255,255,255,0.08)',
            }} 
          />
        ),
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginBottom: Platform.OS === 'ios' ? 0 : 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <SymbolView name="house.fill" size={24} tintColor={color} />,
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color }) => <SymbolView name="checklist" size={24} tintColor={color} />,
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: 'Notes',
          tabBarIcon: ({ color }) => <SymbolView name="note.text" size={24} tintColor={color} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color }) => <SymbolView name="bubble.left.and.bubble.right.fill" size={24} tintColor={color} />,
          tabBarStyle: { display: 'none' } 
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => <SymbolView name="gearshape.fill" size={24} tintColor={color} />,
        }}
      />
      <Tabs.Screen
        name="onboarding"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="auth"
        options={{
          href: null, // Hide from tab bar
        }}
      />
    </Tabs>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme() ?? 'dark';
  const [dbReady, setDbReady] = React.useState(false);

  useEffect(() => {
    initializeLocalDb().then(() => setDbReady(true));
  }, []);

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A0F00' }}>
        <ActivityIndicator size="large" color="#F97316" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <Navigation />
      </AuthProvider>
    </ThemeProvider>
  );
}
