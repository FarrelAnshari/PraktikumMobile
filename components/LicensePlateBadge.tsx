import React from 'react';
import { Platform, Text, View } from 'react-native';
import { palette } from '../styles/theme';

interface LicensePlateBadgeProps {
  plateNumber: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Tactile Indonesian-style black license plate pill with crisp white
 * monospace lettering and subtle inner border.
 */
export function LicensePlateBadge({
  plateNumber,
  size = 'md',
}: LicensePlateBadgeProps) {
  const paddingH = size === 'sm' ? 8 : size === 'lg' ? 14 : 10;
  const paddingV = size === 'sm' ? 3 : size === 'lg' ? 6 : 4;
  const fontSize = size === 'sm' ? 11 : size === 'lg' ? 17 : 13;
  const letterSpacing = size === 'lg' ? 1.5 : 0.9;

  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: palette.plateBg,
        borderRadius: 6,
        padding: 2,
        borderWidth: 1,
        borderColor: '#363F3B',
      }}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: 'rgba(248, 247, 244, 0.25)',
          borderRadius: 4,
          paddingHorizontal: paddingH,
          paddingVertical: paddingV,
        }}
      >
        <Text
          style={{
            color: palette.plateText,
            fontSize,
            fontWeight: '800',
            letterSpacing,
            fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
          }}
        >
          {(plateNumber || '---').toUpperCase()}
        </Text>
      </View>
    </View>
  );
}
