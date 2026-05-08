import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { generateText } from 'ai';
import { defaultModel } from '@/lib/ai';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { eq, asc, and } from 'drizzle-orm';
import { useAuth } from '@/hooks/use-auth';

export default function ChatScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [chatId, setChatId] = useState<number | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  // Load chat history or create a new one
  const loadChat = async () => {
    if (!user?.id) return;
    try {
      // 1. Find or create a chat for this user
      let currentChat = await db.query.chats.findFirst({
        where: eq(schema.chats.userId, user.id),
      });

      if (!currentChat) {
        const [newChat] = await db.insert(schema.chats).values({
          userId: user.id,
          title: 'Main Chat',
        }).returning();
        currentChat = newChat;
      }

      setChatId(currentChat.id);

      // 2. Load messages for this chat
      const history = await db.query.messages.findMany({
        where: eq(schema.messages.chatId, currentChat.id),
        orderBy: [asc(schema.messages.createdAt)],
      });
      
      if (history.length === 0) {
        setMessages([{ 
          id: 'welcome', 
          role: 'assistant', 
          content: `Hello ${user.name}! I'm Pezanura AI. I'm ready to help you optimize your workflow. What's on your mind?` 
        }]);
      } else {
        setMessages(history);
      }
    } catch (error) {
      console.error('Load history error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      loadChat();
    }
  }, [user?.id]);

  useEffect(() => {
    // Scroll to bottom when messages change
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping || !chatId) return;
    
    const userMessageContent = input.trim();
    setInput('');
    setIsTyping(true);
    
    try {
      // 1. Save user message to DB
      const [savedUserMsg] = await db.insert(schema.messages).values({
        chatId: chatId,
        role: 'user',
        content: userMessageContent,
      }).returning();

      setMessages(prev => [...prev, savedUserMsg]);
      
      // 2. Generate AI response
      const { text } = await generateText({
        model: defaultModel,
        system: "You are Pezanura AI, a premium productivity assistant. Provide clear, concise, and professional responses. CRITICAL: Do NOT use markdown bolding (double asterisks like **) or any other markdown formatting symbols in your responses. Your response must be clean, plain text only.",
        prompt: userMessageContent,
      });

      // 3. Save AI message to DB
      const [savedAiMsg] = await db.insert(schema.messages).values({
        chatId: chatId,
        role: 'assistant',
        content: text,
      }).returning();

      setMessages(prev => [...prev, savedAiMsg]);
    } catch (error) {
      console.error('AI Error:', error);
      const errorMessage = { 
        id: Date.now().toString(), 
        role: 'assistant', 
        content: "I'm sorry, I encountered an error. Please check your connection." 
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Sunset Orange theme
        style={StyleSheet.absoluteFill}
      />
      
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <GlassView style={styles.iconButton}>
              <SymbolView name="chevron.left" size={20} tintColor={theme.text} />
            </GlassView>
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Pezanura AI</Text>
            <View style={styles.onlineStatus}>
              <View style={styles.statusDot} />
              <Text style={[styles.statusText, { color: theme.textSecondary }]}>Online</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.moreButton}>
            <GlassView style={styles.iconButton}>
              <SymbolView name="ellipsis" size={20} tintColor={theme.text} />
            </GlassView>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : (
          <ScrollView 
            ref={scrollRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg) => (
              <View 
                key={msg.id} 
                style={[
                  styles.messageWrapper, 
                  msg.role === 'user' ? styles.userMessageWrapper : styles.assistantMessageWrapper
                ]}
              >
                <GlassView 
                  style={[
                    styles.messageBubble,
                    msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
                    msg.role === 'user' && { backgroundColor: theme.primary + '30' }
                  ]}
                >
                  <Text style={[styles.messageText, { color: theme.text }]}>
                    {msg.content}
                  </Text>
                </GlassView>
                <Text style={[styles.messageTime, { color: theme.textSecondary }]}>
                  {msg.role === 'assistant' ? 'AI Assistant' : 'You'}
                </Text>
              </View>
            ))}
            {isTyping && (
              <View style={styles.assistantMessageWrapper}>
                <GlassView style={[styles.messageBubble, styles.assistantBubble]}>
                  <ActivityIndicator size="small" color={theme.primary} />
                </GlassView>
              </View>
            )}
          </ScrollView>
        )}

        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={10}
        >
          <GlassView style={styles.inputContainer}>
            <TouchableOpacity style={styles.attachButton} onPress={() => router.push('/voice')}>
              <SymbolView name="mic.fill" size={22} tintColor={theme.primary} />
            </TouchableOpacity>
            <TextInput 
              placeholder="Message Pezanura..."
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text }]}
              value={input}
              onChangeText={setInput}
              multiline
            />
            <TouchableOpacity 
              style={[styles.sendButton, { backgroundColor: theme.primary }]}
              onPress={handleSend}
            >
              <SymbolView name="arrow.up" size={20} tintColor="#fff" />
            </TouchableOpacity>
          </GlassView>
        </KeyboardAvoidingView>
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
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
  },
  iconButton: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  onlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  moreButton: {
    width: 40,
    height: 40,
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: Spacing.four,
    paddingBottom: 20,
  },
  messageWrapper: {
    marginBottom: Spacing.four,
    maxWidth: '85%',
  },
  userMessageWrapper: {
    alignSelf: 'flex-end',
  },
  assistantMessageWrapper: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
    marginHorizontal: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.four,
    padding: 8,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  attachButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
