import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { STATUS_LABELS, STATUS_COLORS, STATUS_BG_COLORS } from '../lib/constants';

interface Props {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: Props) {
  return (
    <View style={[
      styles.badge,
      { backgroundColor: STATUS_BG_COLORS[status] || '#f1f5f9' },
      size === 'md' && styles.badgeMd,
    ]}>
      <View style={[styles.dot, { backgroundColor: STATUS_COLORS[status] || '#94a3b8' }]} />
      <Text style={[
        styles.text,
        { color: STATUS_COLORS[status] || '#64748b' },
        size === 'md' && styles.textMd,
      ]}>
        {STATUS_LABELS[status] || status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  badgeMd: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
  textMd: {
    fontSize: 13,
  },
});
