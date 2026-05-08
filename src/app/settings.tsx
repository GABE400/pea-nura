import React from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassCard } from '@/components/GlassCard';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useAuth } from '@/hooks/use-auth';

export default function SettingsScreen() {
  const { signOut, user, resetOnboarding } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  // Preference States
  const [notifications, setNotifications] = React.useState(true);
  const [darkMode, setDarkMode] = React.useState(colorScheme === 'dark');
  const [aiPersonalization, setAiPersonalization] = React.useState(true);

  const SettingItem = ({ icon, title, value, onValueChange, type = 'chevron', subtitle }: any) => (
    <TouchableOpacity 
      style={styles.settingItem}
      disabled={type === 'switch'}
      activeOpacity={0.7}
    >
      <GlassView style={styles.settingIconContainer}>
        <SymbolView name={icon} size={20} tintColor={theme.primary} />
      </GlassView>
      <View style={styles.settingTextContainer}>
        <Text style={[styles.settingTitle, { color: theme.text }]}>{title}</Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        )}
      </View>
      {type === 'chevron' && (
        <SymbolView name="chevron.right" size={16} tintColor={theme.textSecondary} />
      )}
      {type === 'switch' && (
        <Switch 
          value={value} 
          onValueChange={onValueChange}
          trackColor={{ false: '#334155', true: theme.primary }}
          thumbColor="#fff"
        />
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']}
        style={StyleSheet.absoluteFill}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Settings</Text>

          {/* Profile Card */}
          <GlassCard style={styles.profileCard}>
            <View style={styles.profileInfo}>
              <GlassView style={styles.avatar}>
                <SymbolView name="person.fill" size={32} tintColor={theme.text} />
              </GlassView>
              <View style={styles.profileText}>
                <Text style={[styles.profileName, { color: theme.text }]}>{user?.name || 'Explorer'}</Text>
                <Text style={[styles.profileEmail, { color: theme.textSecondary }]}>{user?.email || 'No email set'}</Text>
              </View>
              <TouchableOpacity style={styles.editButton}>
                <Text style={{ color: theme.primary, fontWeight: '600' }}>Edit</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>

          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Preferences</Text>
          <GlassView style={styles.settingsGroup}>
            <SettingItem 
              icon="bell.fill" 
              title="Notifications" 
              subtitle="Get alerts for upcoming tasks"
              value={notifications} 
              onValueChange={setNotifications}
              type="switch" 
            />
            <SettingItem 
              icon="moon.fill" 
              title="Dark Mode" 
              subtitle="Easier on the eyes"
              value={darkMode} 
              onValueChange={setDarkMode}
              type="switch" 
            />
            <SettingItem 
              icon="sparkles" 
              title="AI Personalization" 
              subtitle="Let Pezanura learn your habits"
              value={aiPersonalization}
              onValueChange={setAiPersonalization}
              type="switch"
            />
          </GlassView>

          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Account</Text>
          <GlassView style={styles.settingsGroup}>
            <SettingItem 
              icon="lock.fill" 
              title="Security" 
              subtitle="Two-factor authentication"
            />
            <SettingItem 
              icon="creditcard.fill" 
              title="Subscription" 
              subtitle="Pezanura Gold Plan"
            />
            <SettingItem 
              icon="shield.fill" 
              title="Privacy & Terms" 
            />
            <SettingItem 
              icon="questionmark.circle.fill" 
              title="Help & Support" 
            />
            <SettingItem 
              icon="arrow.counterclockwise.circle.fill" 
              title="Replay Onboarding" 
              subtitle="See the intro slides again"
              onPress={resetOnboarding}
            />
          </GlassView>

          <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          
          <Text style={[styles.version, { color: theme.textSecondary }]}>Pezanura v1.0.0 (Gold)</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: 120,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: Spacing.five,
    letterSpacing: -1,
  },
  profileCard: {
    marginBottom: Spacing.five,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  profileText: {
    flex: 1,
    marginLeft: Spacing.three,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
  },
  profileEmail: {
    fontSize: 14,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.two,
    marginLeft: Spacing.one,
  },
  settingsGroup: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: Spacing.five,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.three,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  settingSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  logoutButton: {
    marginTop: Spacing.two,
    paddingVertical: 16,
    alignItems: 'center',
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '700',
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: Spacing.four,
    marginBottom: Spacing.six,
  },
});
