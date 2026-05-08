import React from 'react';
import { StyleSheet, ViewProps, Platform, View } from 'react-native';
import { GlassView as ExpoGlassView } from 'expo-glass-effect';
import { useColorScheme } from 'react-native';
import { Colors } from '@/constants/theme';

interface GlassViewProps extends ViewProps {
  children?: React.ReactNode;
  glassEffectStyle?: 'regular' | 'clear';
  isInteractive?: boolean;
  tintColor?: string;
  intensity?: number;
}

export const GlassView: React.FC<GlassViewProps> = ({
  children,
  style,
  glassEffectStyle = 'regular',
  isInteractive = false,
  tintColor,
  ...props
}) => {
  const colorScheme = useColorScheme() ?? 'light';
  
  // Default tint based on theme if not provided
  const defaultTint = tintColor ?? Colors[colorScheme].glassBackground;

  if (Platform.OS !== 'ios') {
    return (
      <View 
        style={[
          styles.fallback, 
          { backgroundColor: defaultTint },
          style
        ]} 
        {...props}
      >
        {children}
      </View>
    );
  }

  return (
    <ExpoGlassView
      style={style}
      glassEffectStyle={glassEffectStyle}
      isInteractive={isInteractive}
      tintColor={defaultTint}
      {...props}
    >
      {children}
    </ExpoGlassView>
  );
};

const styles = StyleSheet.create({
  fallback: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
});
