import React, { useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, RefreshControl, TextInput, TouchableOpacity, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTicketsStore } from '../../src/stores/tickets-store';
import { TicketCard } from '../../src/components/TicketCard';
import { EmptyState } from '../../src/components/EmptyState';
import { LoadingScreen } from '../../src/components/LoadingScreen';
import { COLORS, STATUS_LABELS, PRIORITY_LABELS } from '../../src/lib/constants';

const STATUS_FILTERS = [
  { key: '', label: 'Все' },
  { key: 'new', label: 'Новые' },
  { key: 'in_progress', label: 'В работе' },
  { key: 'done', label: 'Готовые' },
  { key: 'rejected', label: 'Отклонённые' },
  { key: 'paused', label: 'На паузе' },
];

export default function TicketsScreen() {
  const {
    tickets, loading, refreshing, total, hasMore, filters,
    loadTickets, loadMore, refreshTickets, setFilter, clearFilters,
  } = useTicketsStore();

  useEffect(() => {
    loadTickets(true);
  }, []);

  const renderItem = useCallback(({ item }: any) => (
    <TicketCard ticket={item} />
  ), []);

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Поиск заявок..."
          placeholderTextColor={COLORS.textMuted}
          value={filters.search}
          onChangeText={(text) => setFilter('search', text)}
        />
        {filters.search ? (
          <TouchableOpacity onPress={() => setFilter('search', '')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Status Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chipsContent}>
        {STATUS_FILTERS.map((s) => (
          <TouchableOpacity
            key={s.key}
            style={[styles.chip, filters.status === s.key && styles.chipActive]}
            onPress={() => setFilter('status', filters.status === s.key ? '' : s.key)}
          >
            <Text style={[styles.chipText, filters.status === s.key && styles.chipTextActive]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.totalText}>Найдено: {total}</Text>
    </View>
  );

  if (loading && tickets.length === 0) {
    return <LoadingScreen />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={tickets}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            title="Заявок не найдено"
            message="Попробуйте изменить фильтры или создайте новую заявку"
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshTickets} tintColor={COLORS.primary} />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingBottom: 20 },
  headerContainer: { paddingTop: 12, marginBottom: 8 },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    marginHorizontal: 16, borderRadius: 12, paddingHorizontal: 12, height: 44,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  chipsScroll: { marginTop: 12 },
  chipsContent: { paddingHorizontal: 16, gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#fff' },
  totalText: {
    fontSize: 12, color: COLORS.textMuted, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4,
  },
});
