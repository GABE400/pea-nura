import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassCard } from '@/components/GlassCard';
import { GlassButton } from '@/components/GlassButton';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, desc, count, sql } from 'drizzle-orm';
import { useAuth } from '@/hooks/use-auth';

export default function PezanuraDashboard() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];

  const [stats, setStats] = useState({ pendingTasks: 0, totalTasks: 0 });
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    if (!user?.id) return;
    try {
      // Fetch stats
      const taskStats = await db
        .select({ value: count() })
        .from(schema.tasks)
        .where(
          sql`${schema.tasks.userId} = ${user.id} AND ${schema.tasks.status} = 'todo'`
        );
      
      const totalTaskStats = await db
        .select({ value: count() })
        .from(schema.tasks)
        .where(eq(schema.tasks.userId, user.id));

      setStats({
        pendingTasks: Number(taskStats[0]?.value) || 0,
        totalTasks: Number(totalTaskStats[0]?.value) || 0,
      });

      // Fetch recent tasks as activities
      const recentTasks = await db.query.tasks.findMany({
        where: eq(schema.tasks.userId, user.id),
        limit: 5,
        orderBy: [desc(schema.tasks.createdAt)],
      });
      setRecentActivities(recentTasks);

    } catch (error) {
      console.error('Dashboard fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchDashboardData();
    }
  }, [user?.id]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Warm orange/red fade
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.greeting, { color: theme.textSecondary }]}>Good Morning,</Text>
              <Text style={[styles.userName, { color: theme.text }]}>{user?.name || 'Explorer'}</Text>
            </View>
            <TouchableOpacity style={styles.profileButton} onPress={() => router.push('/settings')}>
              <GlassView style={styles.profileImageContainer}>
                 <SymbolView name="person.fill" size={24} tintColor={theme.text} />
              </GlassView>
            </TouchableOpacity>
          </View>

          {/* Floating Search Bar */}
          <GlassView style={styles.searchBarContainer}>
            <SymbolView name="magnifyingglass" size={20} tintColor={theme.textSecondary} />
            <TextInput 
              placeholder="Ask Pezanura anything..."
              placeholderTextColor={theme.textSecondary}
              style={[styles.searchInput, { color: theme.text }]}
            />
            <TouchableOpacity onPress={() => router.push('/voice')}>
              <SymbolView name="mic.fill" size={20} tintColor={theme.primary} />
            </TouchableOpacity>
          </GlassView>

          {/* AI Insights Card */}
          <GlassCard style={styles.mainCard}>
            <View style={styles.cardHeader}>
              <View style={styles.iconContainer}>
                <SymbolView name="sparkles" size={20} tintColor={theme.primary} />
              </View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Pezanura Insights</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>New</Text>
              </View>
            </View>
            <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
              {stats.pendingTasks > 0 
                ? `You have ${stats.pendingTasks} pending tasks. Pezanura recommends focusing on the most urgent one to boost productivity.`
                : "Great job! You've cleared your task list for now. Time to dream up something new."}
            </Text>
            <GlassButton 
              title="Optimize Schedule" 
              onPress={() => router.push('/chat')} 
              style={styles.cardButton}
            />
          </GlassCard>

          {/* Secondary Widgets Row */}
          <View style={styles.row}>
            <GlassCard style={styles.halfCard}>
              <SymbolView name="checklist" size={24} tintColor="#10B981" />
              <Text style={[styles.widgetValue, { color: theme.text }]}>{stats.pendingTasks}</Text>
              <Text style={[styles.widgetLabel, { color: theme.textSecondary }]}>Active Tasks</Text>
            </GlassCard>
            <GlassCard style={styles.halfCard}>
              <SymbolView name="calendar" size={24} tintColor={theme.accent} />
              <Text style={[styles.widgetValue, { color: theme.text }]}>0</Text>
              <Text style={[styles.widgetLabel, { color: theme.textSecondary }]}>Meetings</Text>
            </GlassCard>
          </View>

          {/* Recent Activity */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Activity</Text>
            <TouchableOpacity onPress={fetchDashboardData}>
              <SymbolView name="arrow.clockwise" size={16} tintColor={theme.textSecondary} />
            </TouchableOpacity>
          </View>
          
          {isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : recentActivities.length === 0 ? (
            <GlassView style={styles.emptyActivity}>
              <Text style={{ color: theme.textSecondary }}>No recent activity found.</Text>
            </GlassView>
          ) : (
            recentActivities.map((activity) => (
              <GlassView key={activity.id} style={styles.activityItem}>
                <View style={[styles.activityIcon, { backgroundColor: (activity.status === 'done' ? '#10B981' : theme.primary) + '20' }]}>
                   <SymbolView 
                    name={activity.status === 'done' ? 'checkmark.circle.fill' : 'circle'} 
                    size={18} 
                    tintColor={activity.status === 'done' ? '#10B981' : theme.primary} 
                  />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={[styles.activityTitle, { color: theme.text }]}>{activity.title}</Text>
                  <Text style={[styles.activityTime, { color: theme.textSecondary }]}>
                    {activity.status === 'done' ? 'Completed' : 'Added recently'}
                  </Text>
                </View>
                <SymbolView name="chevron.right" size={16} tintColor={theme.textSecondary} />
              </GlassView>
            ))
          )}

        </ScrollView>
      </SafeAreaView>

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => router.push('/chat')}
      >
        <LinearGradient
          colors={[theme.primary, theme.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabGradient}
        >
          <SymbolView name="bubble.left.and.bubble.right.fill" size={28} tintColor="#fff" />
        </LinearGradient>
      </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.five,
  },
  greeting: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  userName: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  profileButton: {
    width: 50,
    height: 50,
  },
  profileImageContainer: {
    width: '100%',
    height: '100%',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderRadius: 24,
    marginBottom: Spacing.five,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  searchInput: {
    flex: 1,
    marginLeft: Spacing.two,
    fontSize: 16,
  },
  mainCard: {
    marginBottom: Spacing.four,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.two,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  badge: {
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#818CF8',
    fontSize: 12,
    fontWeight: '700',
  },
  cardBody: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: Spacing.three,
  },
  cardButton: {
    alignSelf: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginBottom: Spacing.five,
  },
  halfCard: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.one,
  },
  widgetValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: Spacing.one,
  },
  widgetLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.three,
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  activityTime: {
    fontSize: 13,
  },
  emptyActivity: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  fab: {
    position: 'absolute',
    bottom: 110, // Increased to clear the new tab bar
    right: 30,
    width: 64,
    height: 64,
    borderRadius: 32,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
