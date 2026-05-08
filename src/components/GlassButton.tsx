import React from 'react';
import { StyleSheet, Text, TouchableOpacity, ViewStyle, StyleProp, TextStyle } from 'react-native';
import { GlassView } from './GlassView';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';

interface GlassButtonProps {
  onPress: () => void;
  title: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  variant?: 'primary' | 'secondary';
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  onPress,
  title,
  style,
  textStyle,
  variant = 'primary',
}) => {
  const colorScheme = useColorScheme() ?? 'light';
  const theme = Colors[colorScheme];

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <GlassView
        isInteractive={true}
        style={[
          styles.button,
          variant === 'primary' && { backgroundColor: theme.primary + '40' },
          style,
        ]}
      >
        <Text style={[styles.text, { color: theme.text }, textStyle]}>
          {title}
        </Text>
      </GlassView>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
});
