import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PRIORITY_LABELS, PRIORITY_COLORS, PRIORITY_BG_COLORS } from '../lib/constants';

interface Props {
  priority: string;
  size?: 'sm' | 'md';
}

export function PriorityBadge({ priority, size = 'sm' }: Props) {
  return (
    <View style={[
      styles.badge,
      { backgroundColor: PRIORITY_BG_COLORS[priority] || '#f1f5f9' },
      size === 'md' && styles.badgeMd,
    ]}>
      <Text style={[
        styles.text,
        { color: PRIORITY_COLORS[priority] || '#64748b' },
        size === 'md' && styles.textMd,
      ]}>
        {PRIORITY_LABELS[priority] || priority}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeMd: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
  textMd: {
    fontSize: 13,
  },
});
