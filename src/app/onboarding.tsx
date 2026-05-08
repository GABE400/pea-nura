import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Dimensions, Animated, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from '@/components/GlassView';
import { GlassButton } from '@/components/GlassButton';
import { Colors, Spacing } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Intelligence Reimagined',
    description: 'Experience a productivity workspace where AI doesn’t just help—it understands.',
    icon: 'sparkles',
    color: '#F97316', // Primary Orange
  },
  {
    id: '2',
    title: 'Flow State, Captured',
    description: 'Your notes and tasks, organized with crystalline clarity. Focus on what matters.',
    icon: 'square.stack.3d.up.fill',
    color: '#FCD34D', // Bright Amber
  },
  {
    id: '3',
    title: 'Always with You',
    description: 'Seamless cloud sync and lightning-fast offline performance. Your data, anywhere.',
    icon: 'cloud.fill',
    color: '#FB923C', // Orange 400
  },
];

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const colorScheme = useColorScheme() ?? 'dark';
  const theme = Colors[colorScheme];
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      completeOnboarding();
      router.replace('/auth');
    }
  };

  const renderSlide = ({ item, index }: any) => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    
    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.8, 1, 0.8],
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0, 1, 0],
    });

    return (
      <View style={styles.slide}>
        <Animated.View style={[styles.iconContainer, { transform: [{ scale }], opacity }]}>
          <GlassView style={[styles.iconGlass, { borderColor: item.color + '40' }]}>
            <SymbolView name={item.icon} size={60} tintColor={item.color} />
          </GlassView>
          {/* Ambient Glow behind icon */}
          <View style={[styles.iconGlow, { backgroundColor: item.color, opacity: 0.2 }]} />
        </Animated.View>

        <Animated.View style={[styles.textContainer, { opacity }]}>
          <Text style={[styles.title, { color: '#FFFFFF' }]}>{item.title}</Text>
          <Text style={[styles.description, { color: 'rgba(255, 255, 255, 0.8)' }]}>
            {item.description}
          </Text>
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.background, '#431407']} // Warm orange/red fade
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea}>
        <FlatList
          ref={flatListRef}
          data={SLIDES}
          renderItem={renderSlide}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          onMomentumScrollEnd={(e) => {
            const index = Math.round(e.nativeEvent.contentOffset.x / width);
            setCurrentIndex(index);
          }}
          keyExtractor={(item) => item.id}
        />

        <View style={styles.footer}>
          {/* Pagination */}
          <View style={styles.pagination}>
            {SLIDES.map((_, i) => {
              const dotWidth = scrollX.interpolate({
                inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                outputRange: [8, 24, 8],
                extrapolate: 'clamp',
              });
              const dotOpacity = scrollX.interpolate({
                inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                outputRange: [0.3, 1, 0.3],
                extrapolate: 'clamp',
              });
              return (
                <Animated.View 
                  key={i} 
                  style={[styles.dot, { width: dotWidth, opacity: dotOpacity, backgroundColor: theme.primary }]} 
                />
              );
            })}
          </View>

          <GlassButton 
            title={currentIndex === SLIDES.length - 1 ? "Begin Journey" : "Continue"} 
            onPress={handleNext}
            style={styles.nextButton}
          />
          
          <TouchableOpacity 
            style={styles.skipButton}
            onPress={() => {
              completeOnboarding();
              router.replace('/auth');
            }}
          >
            <Text style={{ color: 'rgba(255, 255, 255, 0.7)', fontWeight: '600' }}>Skip</Text>
          </TouchableOpacity>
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
  slide: {
    width,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.six,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.six,
  },
  iconGlass: {
    width: 140,
    height: 140,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  iconGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    zIndex: -1,
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: Spacing.three,
    letterSpacing: -1,
  },
  description: {
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: Spacing.two,
  },
  footer: {
    padding: Spacing.six,
    alignItems: 'center',
  },
  pagination: {
    flexDirection: 'row',
    height: 8,
    marginBottom: Spacing.six,
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextButton: {
    width: '100%',
    height: 56,
  },
  skipButton: {
    marginTop: Spacing.four,
    padding: 8,
  },
});
