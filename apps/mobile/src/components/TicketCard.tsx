import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { PRIORITY_COLORS, COLORS, formatTicketNumber } from '../lib/constants';
import { format, isPast, isToday } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Props {
  ticket: any;
}

export function TicketCard({ ticket }: Props) {
  const router = useRouter();
  const isOverdue = isPast(new Date(ticket.due_date)) && !isToday(new Date(ticket.due_date)) &&
    ticket.status !== 'done' && ticket.status !== 'rejected';

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: PRIORITY_COLORS[ticket.priority] || '#e2e8f0' }]}
      onPress={() => router.push(`/ticket/${ticket.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <Text style={styles.number}>{formatTicketNumber(ticket.ticket_number)}</Text>
        <View style={styles.badges}>
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {ticket.title}
      </Text>

      <View style={styles.meta}>
        <Text style={styles.section} numberOfLines={1}>
          {ticket.section?.name}
        </Text>
        <Text style={styles.dot}>•</Text>
        <Text style={[styles.date, isOverdue && styles.overdue]}>
          {isOverdue ? 'Просрочена' : format(new Date(ticket.due_date), 'd MMM', { locale: ru })}
        </Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.author}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {ticket.author?.full_name?.charAt(0) || '?'}
            </Text>
          </View>
          <Text style={styles.authorName} numberOfLines={1}>
            {ticket.author?.full_name}
          </Text>
        </View>
        {ticket.assignee && (
          <View style={styles.assignee}>
            <Text style={styles.assigneeLabel}>→</Text>
            <Text style={styles.assigneeName} numberOfLines={1}>
              {ticket.assignee.full_name}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  number: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: COLORS.textMuted,
  },
  badges: {
    flexDirection: 'row',
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
    lineHeight: 20,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  section: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  dot: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginHorizontal: 6,
  },
  date: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  overdue: {
    color: COLORS.danger,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  authorName: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  assignee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  assigneeLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  assigneeName: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '500',
  },
});
