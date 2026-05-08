import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassCard } from '@/components/GlassCard';
import { GlassButton } from '@/components/GlassButton';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import { useAuth } from '@/hooks/use-auth';
import { generateText } from 'ai';
import { defaultModel } from '@/lib/ai';

export default function NotesScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  
  const [notes, setNotes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);

  // New Note state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fetchNotes = async () => {
    if (!user?.id) return;
    try {
      const result = await db.query.notes.findMany({
        where: eq(schema.notes.userId, user.id),
        orderBy: [desc(schema.notes.createdAt)],
      });
      setNotes(result);
    } catch (error) {
      console.error('Fetch notes error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchNotes();
    }
  }, [user?.id]);

  const handleSave = async () => {
    if (!noteContent.trim()) {
      alert("Note content cannot be empty.");
      return;
    }
    
    const finalTitle = noteTitle.trim() || 'Untitled Note';
    setIsSaving(true);
    
    try {
      // AI Classification
      const { text: category } = await generateText({
        model: defaultModel,
        prompt: `Classify the following note into a single-word category (e.g., Work, Personal, Idea, Finance, Health). Return ONLY the category name.
        
        Title: ${finalTitle}
        Content: ${noteContent}`,
      });

      if (selectedNote) {
        await db.update(schema.notes)
          .set({ 
            title: finalTitle, 
            content: noteContent, 
            category: category.trim(),
            updatedAt: new Date() 
          })
          .where(eq(schema.notes.id, selectedNote.id));
      } else {
        await db.insert(schema.notes).values({
          userId: user.id,
          title: finalTitle,
          content: noteContent,
          category: category.trim(),
        });
      }
      setIsEditing(false);
      setSelectedNote(null);
      setNoteTitle('');
      setNoteContent('');
      fetchNotes();
    } catch (error) {
      console.error('Save note error:', error);
      alert('Failed to save note. Check your connection or try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const summarizeNote = async () => {
    if (!noteContent) return;
    setIsSummarizing(true);
    try {
      const { text } = await generateText({
        model: defaultModel,
        prompt: `Summarize the following note in 3 key bullet points:\n\n${noteContent}`,
      });
      
      if (selectedNote) {
        await db.update(schema.notes)
          .set({ aiSummary: text })
          .where(eq(schema.notes.id, selectedNote.id));
        setSelectedNote({ ...selectedNote, aiSummary: text });
        fetchNotes();
      }
    } catch (error) {
      console.error('Summarize error:', error);
    } finally {
      setIsSummarizing(false);
    }
  };

  const NoteCard = ({ note }: any) => (
    <TouchableOpacity 
      onPress={() => {
        setSelectedNote(note);
        setNoteTitle(note.title);
        setNoteContent(note.content);
        setIsEditing(true);
      }}
      style={styles.cardWrapper}
    >
      <GlassCard style={styles.noteCard}>
        <View>
          <View style={styles.categoryBadge}>
            <Text style={[styles.categoryText, { color: theme.primary }]}>
              {note.category || 'Uncategorized'}
            </Text>
          </View>
          <Text style={[styles.noteTitle, { color: theme.text }]} numberOfLines={1}>
            {note.title}
          </Text>
          <Text style={[styles.noteSnippet, { color: theme.textSecondary }]} numberOfLines={2}>
            {note.content}
          </Text>
        </View>
        <View style={styles.cardFooter}>
          <Text style={[styles.noteDate, { color: theme.textSecondary }]}>
            {new Date(note.createdAt).toLocaleDateString()}
          </Text>
          {note.aiSummary && (
            <SymbolView name="sparkles" size={14} tintColor={theme.accent} />
          )}
        </View>
      </GlassCard>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Warm orange/red fade
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Notes</Text>
          <TouchableOpacity 
            style={styles.addButton} 
            onPress={() => {
              setSelectedNote(null);
              setNoteTitle('');
              setNoteContent('');
              setIsEditing(true);
            }}
          >
            <SymbolView name="square.and.pencil" size={28} tintColor={theme.primary} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <ActivityIndicator size="large" color={theme.primary} style={{ marginTop: 40 }} />
        ) : (
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.notesGrid}>
              {notes.map(note => <NoteCard key={note.id} note={note} />)}
            </View>
          </ScrollView>
        )}

        {/* Edit Modal */}
        <Modal visible={isEditing} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <LinearGradient
              colors={[theme.background, '#431407']} // Matches notes background
              style={StyleSheet.absoluteFill}
            />
            <SafeAreaView style={{ flex: 1 }}>
              <View style={styles.modalHeader}>
                <TouchableOpacity 
                  onPress={() => setIsEditing(false)}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: theme.textSecondary, fontSize: 16 }}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {selectedNote ? 'Edit Note' : 'New Note'}
                </Text>
                <TouchableOpacity 
                  onPress={handleSave}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                  style={{ padding: 8 }}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color={theme.primary} />
                  ) : (
                    <Text style={{ color: theme.primary, fontSize: 16, fontWeight: '700' }}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                <TextInput 
                  style={[styles.inputTitle, { color: theme.text }]}
                  placeholder="Title"
                  placeholderTextColor={theme.textSecondary}
                  value={noteTitle}
                  onChangeText={setNoteTitle}
                />
                
                {selectedNote && (
                  <GlassView style={styles.aiSummaryContainer}>
                    <View style={styles.aiSummaryHeader}>
                      <SymbolView name="sparkles" size={16} tintColor={theme.primary} />
                      <Text style={[styles.aiSummaryLabel, { color: theme.accent }]}>AI Summary</Text>
                      <TouchableOpacity onPress={summarizeNote} disabled={isSummarizing}>
                        {isSummarizing ? (
                          <ActivityIndicator size="small" color={theme.primary} />
                        ) : (
                          <SymbolView name="arrow.clockwise" size={14} tintColor={theme.textSecondary} />
                        )}
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.aiSummaryText, { color: theme.text }]}>
                      {selectedNote.aiSummary || "Tap refresh to generate an AI summary of this note."}
                    </Text>
                  </GlassView>
                )}

                <TextInput 
                  style={[styles.inputContent, { color: theme.text }]}
                  placeholder="Start writing..."
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  value={noteContent}
                  onChangeText={setNoteContent}
                />
              </ScrollView>
            </SafeAreaView>
          </View>
        </Modal>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.four,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  addButton: {
    padding: 4,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: 120,
  },
  notesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  cardWrapper: {
    width: '47%',
  },
  noteCard: {
    padding: 16,
    minHeight: 160, // Use minHeight to prevent overflow
    justifyContent: 'space-between',
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  noteSnippet: {
    fontSize: 14,
    lineHeight: 20,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(249, 115, 22, 0.15)', // Orange tint
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.2)', // Orange border
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  noteDate: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.four,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalBody: {
    padding: Spacing.four,
  },
  inputTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: Spacing.four,
  },
  inputContent: {
    fontSize: 18,
    lineHeight: 28,
    minHeight: 300,
    textAlignVertical: 'top',
  },
  aiSummaryContainer: {
    padding: 16,
    borderRadius: 20,
    marginBottom: Spacing.five,
    backgroundColor: 'rgba(252, 211, 77, 0.05)', // Amber tint
    borderWidth: 1,
    borderColor: 'rgba(252, 211, 77, 0.2)', // Amber border
  },
  aiSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  aiSummaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    flex: 1,
  },
  aiSummaryText: {
    fontSize: 15,
    lineHeight: 22,
    fontStyle: 'italic',
  },
});
