import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassCard } from '@/components/GlassCard';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import { transcribeAudio, defaultModel } from '@/lib/ai';
import { generateText } from 'ai';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { useAuth } from '@/hooks/use-auth';
import { Platform } from 'react-native';

// Safely attempt to import expo-av only on native platforms
let Audio: any = null;
if (Platform.OS !== 'web') {
  try {
    Audio = require('expo-av').Audio;
  } catch (e) {
    console.warn('Expo AV native module not found.');
  }
}

export default function VoiceCaptureScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  
  const [recording, setRecording] = useState<any>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<'idle' | 'recording' | 'transcribing' | 'processing' | 'done'>('idle');
  const [transcription, setTranscription] = useState('');
  const [aiResult, setAiResult] = useState<any>(null);

  useEffect(() => {
    // Request permissions on mount if Audio is available
    async function getPermissions() {
      if (Audio) {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Microphone access is required for voice capture.');
        }
      }
    }
    getPermissions();

    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  async function startRecording() {
    if (!Audio) {
      Alert.alert('Unavailable', 'Voice recording is not supported in this environment.');
      return;
    }

    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Denied', 'Microphone access is required for voice capture.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
      setStatus('recording');
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Could not start recording. If you are on a simulator, ensure your Mac microphone is connected.');
    }
  }

  async function stopRecording() {
    if (!recording) return;
    setIsRecording(false);
    setStatus('transcribing');
    
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (uri) {
        const text = await transcribeAudio(uri);
        setTranscription(text);
        
        setStatus('processing');
        const { text: aiResponse } = await generateText({
          model: defaultModel,
          system: "Analyze the transcript and decide if it's a TASK or NOTE. Return ONLY a JSON object: {\"type\": \"TASK\", \"title\": \"...\"} or {\"type\": \"NOTE\", \"title\": \"...\", \"content\": \"...\", \"category\": \"...\"}. No markdown.",
          prompt: `Transcript: "${text}"`,
        });

        const result = JSON.parse(aiResponse);
        setAiResult(result);

        if (result.type === 'TASK') {
          await db.insert(schema.tasks).values({
            userId: user.id,
            title: result.title,
            status: 'todo',
            priority: 'medium',
          });
        } else {
          await db.insert(schema.notes).values({
            userId: user.id,
            title: result.title,
            content: result.content || text,
            category: result.category || 'Uncategorized',
          });
        }
        setStatus('done');
      }
    } catch (err) {
      console.error('Failed to stop recording', err);
      setStatus('idle');
    }
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Warm orange/red fade
        style={StyleSheet.absoluteFill}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <SymbolView name="xmark" size={24} tintColor={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Voice Capture</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.content}>
          <View style={styles.visualizerContainer}>
             <View style={[styles.glow, { backgroundColor: isRecording ? theme.primary : theme.accent, opacity: isRecording ? 0.4 : 0.1 }]} />
             <SymbolView 
                name={isRecording ? "waveform.and.mic" : "mic.fill"} 
                size={80} 
                tintColor={isRecording ? theme.primary : theme.textSecondary} 
              />
          </View>

          <View style={styles.statusContainer}>
            <Text style={[styles.statusText, { color: theme.text }]}>
              {status === 'idle' ? "Tap to start recording" :
               status === 'recording' ? "Pezanura is listening..." :
               status === 'transcribing' ? "Transcribing your voice..." :
               status === 'processing' ? "Analyzing with AI..." :
               "Captured successfully!"
              }
            </Text>
          </View>

          {transcription && (
            <GlassCard style={styles.resultCard}>
              <Text style={[styles.resultLabel, { color: theme.textSecondary }]}>Transcript</Text>
              <Text style={[styles.resultText, { color: theme.text }]}>{transcription}</Text>
              
              {aiResult && (
                <View style={styles.aiBadgeContainer}>
                   <GlassView style={styles.aiBadge}>
                      <SymbolView 
                        name={aiResult.type === 'TASK' ? 'checklist' : 'note.text'} 
                        size={14} 
                        tintColor={theme.primary} 
                      />
                      <Text style={[styles.aiBadgeText, { color: theme.text }]}>
                        Saved as {aiResult.type}
                      </Text>
                   </GlassView>
                </View>
              )}
            </GlassCard>
          )}
        </View>

        <View style={styles.footer}>
          {status === 'done' ? (
            <TouchableOpacity onPress={() => router.back()} style={[styles.recordButton, { backgroundColor: theme.primary }]}>
               <SymbolView name="checkmark" size={32} tintColor="#fff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[
                styles.recordButton, 
                { backgroundColor: isRecording ? '#EF4444' : theme.primary }
              ]}
              onPress={isRecording ? stopRecording : startRecording}
            >
              <SymbolView 
                name={isRecording ? "stop.fill" : "mic.fill"} 
                size={32} 
                tintColor="#fff" 
              />
            </TouchableOpacity>
          )}
        </View>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  backButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.six,
  },
  visualizerContainer: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.six,
  },
  glow: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
  },
  statusContainer: {
    marginBottom: Spacing.six,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  resultCard: {
    width: '100%',
    padding: 20,
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  resultText: {
    fontSize: 16,
    lineHeight: 24,
  },
  aiBadgeContainer: {
    flexDirection: 'row',
    marginTop: 16,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  aiBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    padding: Spacing.six,
    alignItems: 'center',
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});
