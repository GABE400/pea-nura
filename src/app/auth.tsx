import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassButton } from '@/components/GlassButton';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateForm = () => {
    if (!email.includes('@') || email.length < 5) {
      setError('Please enter a valid email address.');
      return false;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return false;
    }
    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your name.');
        return false;
      }
      if (!agreeToTerms) {
        setError('You must agree to the Terms and Conditions.');
        return false;
      }
    }
    setError(null);
    return true;
  };

  const handleAuth = async () => {
    if (!validateForm()) return;
    
    setIsLoading(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp(name, email, password);
      }
      router.replace('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Sunset Orange/Amber gradient
        style={StyleSheet.absoluteFill}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <View style={styles.content}>
            {/* Logo Area */}
            <View style={styles.logoContainer}>
              <GlassView style={styles.logoGlass}>
                <SymbolView name="sparkles" size={40} tintColor={theme.primary} />
              </GlassView>
              <Text style={[styles.appName, { color: theme.text }]}>Pezanura</Text>
              <Text style={[styles.tagline, { color: theme.textSecondary }]}>
                Your AI-Powered Productivity Space
              </Text>
            </View>

            {/* Form Area */}
            <GlassView style={styles.formContainer}>
              <Text style={[styles.formTitle, { color: theme.text }]}>
                {mode === 'login' ? 'Welcome Back' : 'Create Account'}
              </Text>

              {error && (
                <View style={styles.errorContainer}>
                  <SymbolView name="exclamationmark.triangle.fill" size={14} tintColor="#ef4444" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
              
              {mode === 'signup' && (
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>Full Name</Text>
                  <GlassView style={styles.inputWrapper}>
                    <SymbolView name="person.fill" size={18} tintColor={theme.textSecondary} />
                    <TextInput 
                      style={[styles.input, { color: theme.text }]}
                      placeholder="Alex Chen"
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      value={name}
                      onChangeText={setName}
                    />
                  </GlassView>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
                <GlassView style={styles.inputWrapper}>
                  <SymbolView name="envelope.fill" size={18} tintColor={theme.textSecondary} />
                  <TextInput 
                    style={[styles.input, { color: theme.text }]}
                    placeholder="alex@example.com"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </GlassView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Password</Text>
                <GlassView style={styles.inputWrapper}>
                  <SymbolView name="lock.fill" size={18} tintColor={theme.textSecondary} />
                  <TextInput 
                    style={[styles.input, { color: theme.text }]}
                    placeholder="••••••••"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                  />
                </GlassView>
              </View>

              {mode === 'signup' && (
                <TouchableOpacity 
                  style={styles.termsRow} 
                  onPress={() => setAgreeToTerms(!agreeToTerms)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.checkbox, 
                    { borderColor: theme.textSecondary },
                    agreeToTerms && { backgroundColor: theme.primary, borderColor: theme.primary }
                  ]}>
                    {agreeToTerms && <SymbolView name="checkmark" size={12} tintColor="#fff" />}
                  </View>
                  <Text style={[styles.termsText, { color: theme.textSecondary }]}>
                    I agree to the <Text style={{ color: theme.primary, fontWeight: '700' }}>Terms and Conditions</Text>
                  </Text>
                </TouchableOpacity>
              )}

              {mode === 'login' && (
                <TouchableOpacity style={styles.forgotPassword}>
                  <Text style={{ color: theme.primary, fontSize: 13, fontWeight: '600' }}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity 
                onPress={handleAuth} 
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#F97316', '#EA580C']}
                  style={styles.authButton}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.authButtonText}>
                      {mode === 'login' ? 'Sign In' : 'Sign Up'}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </GlassView>

            {/* Toggle Mode */}
            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, { color: theme.textSecondary }]}>
                {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
              </Text>
              <TouchableOpacity onPress={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError(null);
              }}>
                <Text style={{ color: theme.primary, fontWeight: '700' }}>
                  {mode === 'login' ? 'Sign Up' : 'Sign In'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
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
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.five,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.six,
  },
  logoGlass: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: Spacing.three,
  },
  appName: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 4,
  },
  formContainer: {
    padding: Spacing.five,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: Spacing.five,
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    marginBottom: Spacing.four,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.five,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  termsText: {
    fontSize: 13,
    flex: 1,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.five,
  },
  authButton: {
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  authButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.six,
  },
  toggleText: {
    fontSize: 14,
  },
});
