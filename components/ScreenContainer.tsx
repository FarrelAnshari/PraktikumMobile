import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

interface ScreenContainerProps {
  children: React.ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Centers screen content with a comfortable max-width on desktop web
 * while keeping full-bleed responsive padding on mobile viewports.
 */
export function ScreenContainer({
  children,
  maxWidth = 980,
  style,
}: ScreenContainerProps) {
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth,
          alignSelf: 'center',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
