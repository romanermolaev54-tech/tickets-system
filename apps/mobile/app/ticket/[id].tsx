import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, RefreshControl, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { useAuthStore } from '../../src/stores/auth-store';
import { StatusBadge } from '../../src/components/StatusBadge';
import { PriorityBadge } from '../../src/components/PriorityBadge';
import { LoadingScreen } from '../../src/components/LoadingScreen';
import {
  COLORS, STATUS_LABELS, formatTicketNumber,
} from '../../src/lib/constants';
import { format, formatDistanceToNow, isPast, isToday } from 'date-fns';
import { ru } from 'date-fns/locale';

const STATUS_TRANSITIONS: Record<string, { value: string; label: string; color: string }[]> = {
  new: [
    { value: 'in_progress', label: 'В работу', color: '#f59e0b' },
    { value: 'rejected', label: 'Отклонить', color: '#ef4444' },
  ],
  in_progress: [
    { value: 'done', label: 'Готово', color: '#22c55e' },
    { value: 'paused', label: 'Пауза', color: '#6b7280' },
  ],
  paused: [
    { value: 'in_progress', label: 'Возобновить', color: '#f59e0b' },
  ],
  done: [
    { value: 'in_progress', label: 'Вернуть', color: '#f59e0b' },
  ],
  rejected: [
    { value: 'new', label: 'Переоткрыть', color: '#3b82f6' },
  ],
};

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuthStore();

  const [ticket, setTicket] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTicket = useCallback(async () => {
    const { data } = await supabase
      .from('tickets')
      .select(`
        *, section:sections(name), category:categories(name),
        author:profiles!tickets_author_id_fkey(id, full_name, avatar_url),
        assignee:profiles!tickets_assignee_id_fkey(id, full_name, avatar_url)
      `)
      .eq('id', id)
      .single();
    if (data) setTicket(data);
    setLoading(false);
  }, [id]);

  const loadComments = useCallback(async () => {
    const { data } = await supabase
      .from('comments')
      .select('*, author:profiles!comments_author_id_fkey(full_name, avatar_url)')
      .eq('ticket_id', id)
      .order('created_at', { ascending: true });
    if (data) setComments(data);
  }, [id]);

  const loadAttachments = useCallback(async () => {
    const { data } = await supabase
      .from('attachments')
      .select('*')
      .eq('ticket_id', id)
      .order('created_at', { ascending: false });
    if (data) setAttachments(data);
  }, [id]);

  useEffect(() => {
    loadTicket();
    loadComments();
    loadAttachments();
  }, [loadTicket, loadComments, loadAttachments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadTicket(), loadComments(), loadAttachments()]);
    setRefreshing(false);
  };

  const changeStatus = async (newStatus: string) => {
    const { error } = await supabase.from('tickets').update({ status: newStatus }).eq('id', id);
    if (error) {
      Alert.alert('Ошибка', error.message);
    } else {
      loadTicket();
    }
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    setSubmitting(true);

    const { error } = await supabase.from('comments').insert({
      ticket_id: id,
      author_id: profile!.id,
      text: commentText.trim(),
    });

    if (error) {
      Alert.alert('Ошибка', error.message);
    } else {
      setCommentText('');
      loadComments();
    }
    setSubmitting(false);
  };

  if (loading) return <LoadingScreen />;
  if (!ticket) return null;

  const isOverdue = isPast(new Date(ticket.due_date)) && !isToday(new Date(ticket.due_date)) &&
    ticket.status !== 'done' && ticket.status !== 'rejected';
  const actions = STATUS_TRANSITIONS[ticket.status] || [];

  return (
    <>
      <Stack.Screen options={{ headerTitle: formatTicketNumber(ticket.ticket_number) }} />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        >
          {/* Status & Priority */}
          <View style={styles.badgeRow}>
            <StatusBadge status={ticket.status} size="md" />
            <PriorityBadge priority={ticket.priority} size="md" />
            {isOverdue && (
              <View style={styles.overdueBadge}>
                <Text style={styles.overdueText}>Просрочена</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text style={styles.title}>{ticket.title}</Text>

          {/* Description */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Описание</Text>
            <Text style={styles.description}>{ticket.description}</Text>
          </View>

          {/* Info */}
          <View style={styles.card}>
            <InfoRow label="Раздел" value={ticket.section?.name} />
            <InfoRow label="Категория" value={ticket.category?.name} />
            <InfoRow
              label="Срок"
              value={format(new Date(ticket.due_date), 'd MMMM yyyy', { locale: ru })}
              valueColor={isOverdue ? COLORS.danger : undefined}
            />
            <InfoRow label="Автор" value={ticket.author?.full_name} />
            <InfoRow label="Исполнитель" value={ticket.assignee?.full_name || 'Не назначен'} />
            <InfoRow
              label="Создана"
              value={formatDistanceToNow(new Date(ticket.created_at), { addSuffix: true, locale: ru })}
            />
          </View>

          {/* Actions */}
          {actions.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Действия</Text>
              <View style={styles.actionsRow}>
                {actions.map(action => (
                  <TouchableOpacity
                    key={action.value}
                    style={[styles.actionBtn, { borderColor: action.color }]}
                    onPress={() => changeStatus(action.value)}
                  >
                    <Text style={[styles.actionText, { color: action.color }]}>{action.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Attachments */}
          {attachments.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Вложения ({attachments.length})</Text>
              {attachments.map(att => (
                <View key={att.id} style={styles.attachmentRow}>
                  <Ionicons
                    name={att.file_type?.startsWith('image/') ? 'image-outline' : 'document-outline'}
                    size={20}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.attachmentName} numberOfLines={1}>{att.file_name}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Comments */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Комментарии ({comments.length})</Text>
            {comments.map(comment => (
              <View key={comment.id} style={styles.commentItem}>
                <View style={styles.commentHeader}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.commentAvatarText}>
                      {comment.author?.full_name?.charAt(0) || '?'}
                    </Text>
                  </View>
                  <View style={styles.commentMeta}>
                    <Text style={styles.commentAuthor}>{comment.author?.full_name}</Text>
                    <Text style={styles.commentDate}>
                      {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: ru })}
                    </Text>
                  </View>
                </View>
                <Text style={styles.commentText}>{comment.text}</Text>
              </View>
            ))}
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Comment Input */}
        <View style={styles.commentInput}>
          <TextInput
            style={styles.commentField}
            placeholder="Написать комментарий..."
            placeholderTextColor={COLORS.textMuted}
            value={commentText}
            onChangeText={setCommentText}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, !commentText.trim() && styles.sendBtnDisabled]}
            onPress={addComment}
            disabled={!commentText.trim() || submitting}
          >
            <Ionicons name="send" size={20} color={commentText.trim() ? '#fff' : COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

function InfoRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={infoStyles.row}>
      <Text style={infoStyles.label}>{label}</Text>
      <Text style={[infoStyles.value, valueColor ? { color: valueColor, fontWeight: '600' } : null]}>{value}</Text>
    </View>
  );
}

const infoStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f8fafc' },
  label: { fontSize: 13, color: COLORS.textSecondary },
  value: { fontSize: 13, color: COLORS.text, fontWeight: '500', maxWidth: '60%', textAlign: 'right' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  badgeRow: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 0, flexWrap: 'wrap' },
  overdueBadge: { backgroundColor: '#fef2f2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  overdueText: { fontSize: 12, fontWeight: '600', color: COLORS.danger },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text, padding: 16, paddingTop: 12, lineHeight: 26 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12, borderRadius: 12, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 3, elevation: 1,
  },
  cardLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 12 },
  description: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  actionsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  actionBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5 },
  actionText: { fontSize: 14, fontWeight: '600' },
  attachmentRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f8fafc' },
  attachmentName: { fontSize: 13, color: COLORS.text, flex: 1 },
  commentItem: { marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f8fafc', paddingBottom: 12 },
  commentHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  commentAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  commentAvatarText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  commentMeta: { flex: 1 },
  commentAuthor: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  commentDate: { fontSize: 11, color: COLORS.textMuted },
  commentText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  commentInput: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12,
    backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  commentField: {
    flex: 1, backgroundColor: COLORS.background, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 10, fontSize: 14, color: COLORS.text, maxHeight: 100,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.border },
});
