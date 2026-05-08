import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassCard } from '@/components/GlassCard';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { useAuth } from '@/hooks/use-auth';

export default function TasksScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  
  const [tasks, setTasks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Fetch tasks from remote database
  const fetchTasks = async () => {
    if (!user?.id) return;
    try {
      const result = await db.query.tasks.findMany({
        where: eq(schema.tasks.userId, user.id),
        orderBy: [desc(schema.tasks.createdAt)],
      });
      setTasks(result);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchTasks();
    }
  }, [user?.id]);

  const toggleTask = async (id: number, currentStatus: string) => {
    const newStatus = currentStatus === 'done' ? 'todo' : 'done';
    try {
      await db
        .update(schema.tasks)
        .set({ status: newStatus })
        .where(eq(schema.tasks.id, id));
      
      // Update local state for instant feedback
      setTasks(tasks.map(t => t.id === id ? { ...t, status: newStatus } : t));
    } catch (error) {
      console.error('Toggle error:', error);
    }
  };

  const addTask = async () => {
    if (!newTaskTitle.trim() || !user?.id) return;
    try {
      await db.insert(schema.tasks).values({
        title: newTaskTitle,
        userId: user.id,
        status: 'todo',
        priority: 'medium',
      });
      setNewTaskTitle('');
      setIsAdding(false);
      fetchTasks(); // Refresh list
    } catch (error) {
      console.error('Add error:', error);
    }
  };

  const TaskItem = ({ task }: any) => {
    const isCompleted = task.status === 'done';
    return (
      <GlassView style={styles.taskItem}>
        <TouchableOpacity 
          style={[
            styles.checkbox, 
            { borderColor: isCompleted ? theme.primary : theme.textSecondary },
            isCompleted && { backgroundColor: theme.primary }
          ]}
          onPress={() => toggleTask(task.id, task.status)}
        >
          {isCompleted && <SymbolView name="checkmark" size={14} tintColor="#fff" />}
        </TouchableOpacity>
        <View style={styles.taskContent}>
          <Text style={[
            styles.taskTitle, 
            { color: theme.text },
            isCompleted && { textDecorationLine: 'line-through', opacity: 0.5 }
          ]}>
            {task.title}
          </Text>
          <Text style={[styles.taskMeta, { color: theme.textSecondary }]}>
            {task.priority.toUpperCase()} • Today
          </Text>
        </View>
        <SymbolView name="star" size={18} tintColor={theme.textSecondary} />
      </GlassView>
    );
  };

  const completedCount = tasks.filter(t => t.status === 'done').length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Warm orange/red fade
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Tasks</Text>
            <TouchableOpacity 
              style={styles.addButton} 
              onPress={() => setIsAdding(true)}
            >
              <SymbolView name="plus.circle.fill" size={32} tintColor={theme.primary} />
            </TouchableOpacity>
          </View>

          {/* Progress Overview */}
          <GlassCard style={styles.progressCard}>
            <View style={styles.progressInfo}>
              <View>
                <Text style={[styles.progressTitle, { color: theme.text }]}>{progress}% Complete</Text>
                <Text style={[styles.progressSubtitle, { color: theme.textSecondary }]}>
                  {tasks.length - completedCount} active tasks for today
                </Text>
              </View>
              <View style={styles.progressRing}>
                <SymbolView name="circle.dashed" size={50} tintColor={theme.primary} />
              </View>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { backgroundColor: theme.primary, width: `${progress}%` }]} />
            </View>
          </GlassCard>

          {isAdding && (
            <GlassView style={styles.addInputContainer}>
              <TextInput 
                autoFocus
                style={[styles.addInput, { color: theme.text }]}
                placeholder="What needs to be done?"
                placeholderTextColor={theme.textSecondary}
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                onSubmitEditing={addTask}
              />
              <View style={styles.addActions}>
                <TouchableOpacity onPress={() => setIsAdding(false)}>
                  <Text style={{ color: theme.textSecondary }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={addTask} style={[styles.saveButton, { backgroundColor: theme.primary }]}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
                </TouchableOpacity>
              </View>
            </GlassView>
          )}

          <Text style={[styles.sectionTitle, { color: theme.text }]}>Your Tasks</Text>
          
          {isLoading ? (
            <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 40 }} />
          ) : tasks.length === 0 ? (
            <GlassView style={styles.emptyState}>
              <Text style={{ color: theme.textSecondary }}>No tasks yet. Tap + to add one!</Text>
            </GlassView>
          ) : (
            tasks.map(task => <TaskItem key={task.id} task={task} />)
          )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  addButton: {
    padding: 4,
  },
  progressCard: {
    marginBottom: Spacing.five,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  progressTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  progressSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  progressRing: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  addInputContainer: {
    padding: 16,
    borderRadius: 24,
    marginBottom: Spacing.four,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  addInput: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  addActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 16,
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.three,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.three,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  taskMeta: {
    fontSize: 13,
    marginTop: 2,
  },
  emptyState: {
    padding: 40,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginTop: 10,
  },
});
