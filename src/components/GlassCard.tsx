import React from 'react';
import { StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { GlassView } from './GlassView';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, style, interactive = false }) => {
  return (
    <GlassView
      isInteractive={interactive}
      style={[styles.card, style]}
    >
      {children}
    </GlassView>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24, // Clean curve
    padding: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)', // Extremely subtle border
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
});
