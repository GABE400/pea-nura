import React, { createContext, useContext, useState, useEffect } from 'react';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

interface AuthContextType {
  user: any | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  isLoading: boolean;
  isOnboarded: boolean;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_STORAGE_KEY = 'pezanura_user_session';
const ONBOARDING_KEY = 'pezanura_onboarding_status';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);

  useEffect(() => {
    async function loadSession() {
      try {
        const [storedUser, onboardingStatus] = await Promise.all([
          SecureStore.getItemAsync(USER_STORAGE_KEY),
          SecureStore.getItemAsync(ONBOARDING_KEY),
        ]);

        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
        if (onboardingStatus === 'true') {
          setIsOnboarded(true);
        }
      } catch (error) {
        console.error('Failed to load auth session:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadSession();
  }, []);

  const hashPassword = async (password: string) => {
    return await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      password
    );
  };

  const signIn = async (email: string, password: string) => {
    const hashedPassword = await hashPassword(password);
    
    const results = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1);

    const foundUser = results[0];

    if (!foundUser || foundUser.password !== hashedPassword) {
      throw new Error('Invalid email or password');
    }

    const sessionUser = {
      id: foundUser.id,
      name: foundUser.name,
      email: foundUser.email,
      avatarUrl: foundUser.avatarUrl,
    };

    setUser(sessionUser);
    await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(sessionUser));
  };

  const signUp = async (name: string, email: string, password: string) => {
    const hashedPassword = await hashPassword(password);
    
    // Check if user already exists
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1);

    if (existing.length > 0) {
      throw new Error('An account with this email already exists');
    }

    const [newUser] = await db.insert(users).values({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
    }).returning();

    const sessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      avatarUrl: newUser.avatarUrl,
    };

    setUser(sessionUser);
    await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(sessionUser));
  };

  const signOut = async () => {
    setUser(null);
    await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
  };

  const completeOnboarding = async () => {
    setIsOnboarded(true);
    await SecureStore.setItemAsync(ONBOARDING_KEY, 'true');
  };

  const resetOnboarding = async () => {
    setIsOnboarded(false);
    await SecureStore.deleteItemAsync(ONBOARDING_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut, isLoading, isOnboarded, completeOnboarding, resetOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
