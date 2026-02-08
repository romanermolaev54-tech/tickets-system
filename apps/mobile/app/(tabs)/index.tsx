import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../src/lib/supabase';
import { useAuthStore } from '../../src/stores/auth-store';
import { StatsCard } from '../../src/components/StatsCard';
import { TicketCard } from '../../src/components/TicketCard';
import { COLORS, formatTicketNumber } from '../../src/lib/constants';
import { isPast, isToday } from 'date-fns';

export default function DashboardScreen() {
  const { profile } = useAuthStore();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [tickets, setTickets] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, newCount: 0, inProgress: 0, done: 0, overdue: 0 });

  const loadData = useCallback(async () => {
    const { data } = await supabase
      .from('tickets')
      .select('*, section:sections(name), category:categories(name), author:profiles!tickets_author_id_fkey(full_name, avatar_url), assignee:profiles!tickets_assignee_id_fkey(full_name, avatar_url)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) {
      setTickets(data);
      setStats({
        total: data.length,
        newCount: data.filter(t => t.status === 'new').length,
        inProgress: data.filter(t => t.status === 'in_progress').length,
        done: data.filter(t => t.status === 'done').length,
        overdue: data.filter(t =>
          isPast(new Date(t.due_date)) && !isToday(new Date(t.due_date)) &&
          t.status !== 'done' && t.status !== 'rejected'
        ).length,
      });
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const recentTickets = tickets.slice(0, 5);
  const overdueTickets = tickets.filter(t =>
    isPast(new Date(t.due_date)) && !isToday(new Date(t.due_date)) &&
    t.status !== 'done' && t.status !== 'rejected'
  ).slice(0, 3);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      {/* Welcome */}
      <View style={styles.welcome}>
        <Text style={styles.greeting}>
          Привет, {profile?.full_name?.split(' ')[0]}! 👋
        </Text>
        <Text style={styles.subtitle}>Обзор ваших заявок</Text>
      </View>

      {/* Stats */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll} contentContainerStyle={styles.statsContent}>
        <StatsCard title="Всего" value={stats.total} color={COLORS.primary} bgColor={COLORS.primaryLight} />
        <StatsCard title="Новые" value={stats.newCount} color="#3b82f6" bgColor="#eff6ff" />
        <StatsCard title="В работе" value={stats.inProgress} color="#f59e0b" bgColor="#fffbeb" />
        <StatsCard title="Готовы" value={stats.done} color="#22c55e" bgColor="#f0fdf4" />
        <StatsCard title="Просрочены" value={stats.overdue} color="#ef4444" bgColor="#fef2f2" />
      </ScrollView>

      {/* Overdue Alert */}
      {overdueTickets.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: COLORS.danger }]}>
              ⚠️ Просроченные
            </Text>
          </View>
          {overdueTickets.map(ticket => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))}
        </View>
      )}

      {/* Recent Tickets */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Последние заявки</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/tickets')}>
            <Text style={styles.seeAll}>Все →</Text>
          </TouchableOpacity>
        </View>
        {recentTickets.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Заявок пока нет</Text>
          </View>
        ) : (
          recentTickets.map(ticket => (
            <TicketCard key={ticket.id} ticket={ticket} />
          ))
        )}
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  welcome: { padding: 20, paddingBottom: 4 },
  greeting: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  statsScroll: { marginTop: 16 },
  statsContent: { paddingHorizontal: 16, paddingBottom: 8 },
  section: { marginTop: 20 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  seeAll: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  emptyBox: {
    marginHorizontal: 16, padding: 32, backgroundColor: '#fff', borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14, color: COLORS.textSecondary },
});
