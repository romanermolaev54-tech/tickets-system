'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { StatusBadge } from '@/components/status-badge';
import { PriorityBadge } from '@/components/priority-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar } from '@/components/ui/avatar';
import { formatDate, formatTicketNumber, isDueDateOverdue } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: '', label: 'Все статусы' },
  { value: 'new', label: 'Новая' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'done', label: 'Выполнена' },
  { value: 'rejected', label: 'Отклонена' },
  { value: 'paused', label: 'На паузе' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'Все приоритеты' },
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
  { value: 'critical', label: 'Критический' },
];

export default function TicketsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();

  const [tickets, setTickets] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || '');
  const [sectionFilter, setSectionFilter] = useState(searchParams.get('section') || '');
  const [page, setPage] = useState(1);
  const perPage = 20;

  const loadSections = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('sections')
      .select('id, name')
      .eq('is_active', true)
      .order('sort_order');
    if (data) setSections(data);
  }, []);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    let query = supabase
      .from('tickets')
      .select(
        '*, section:sections(name), category:categories(name), author:profiles!tickets_author_id_fkey(full_name, avatar_url), assignee:profiles!tickets_assignee_id_fkey(full_name, avatar_url)',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);

    if (statusFilter) query = query.eq('status', statusFilter);
    if (priorityFilter) query = query.eq('priority', priorityFilter);
    if (sectionFilter) query = query.eq('section_id', sectionFilter);
    if (search) {
      query = query.or(`title.ilike.%${search}%,ticket_number.eq.${parseInt(search) || 0}`);
    }

    const { data, count } = await query;
    if (data) setTickets(data);
    if (count !== null) setTotal(count);
    setLoading(false);
  }, [statusFilter, priorityFilter, sectionFilter, search, page]);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const sectionOptions = [
    { value: '', label: 'Все разделы' },
    ...sections.map(s => ({ value: s.id, label: s.name })),
  ];

  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Заявки</h1>
          <p className="text-sm text-gray-500">Всего: {total}</p>
        </div>
        <Link href="/tickets/create">
          <Button>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-2"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
            Создать заявку
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Input
            placeholder="Поиск по названию или номеру..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <Select
            options={sectionOptions}
            value={sectionFilter}
            onChange={(e) => { setSectionFilter(e.target.value); setPage(1); }}
          />
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          />
          <Select
            options={PRIORITY_OPTIONS}
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
          />
          <Button
            variant="outline"
            onClick={() => {
              setSearch(''); setStatusFilter(''); setPriorityFilter(''); setSectionFilter(''); setPage(1);
            }}
          >
            Сбросить
          </Button>
        </div>
      </Card>

      {/* Tickets List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-400">
              <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Заявок не найдено</h3>
          <p className="text-sm text-gray-500 mt-1">Попробуйте изменить фильтры или создайте новую заявку</p>
          <Link href="/tickets/create" className="mt-4 inline-block">
            <Button>Создать заявку</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-2">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className="block rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md transition-all hover:border-primary-200 dark:bg-gray-900 dark:border-gray-800"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-xs font-mono text-gray-400">
                      {formatTicketNumber(ticket.ticket_number)}
                    </span>
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                    {isDueDateOverdue(ticket.due_date) && ticket.status !== 'done' && ticket.status !== 'rejected' && (
                      <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                        Просрочена
                      </span>
                    )}
                  </div>
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {ticket.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-500">
                    <span>{ticket.section?.name}</span>
                    <span>•</span>
                    <span>{ticket.category?.name}</span>
                    <span>•</span>
                    <span>Создана: {formatDate(ticket.created_at)}</span>
                    <span>•</span>
                    <span className={isDueDateOverdue(ticket.due_date) && ticket.status !== 'done' ? 'text-red-600 font-medium' : ''}>
                      Срок: {formatDate(ticket.due_date)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  {ticket.assignee ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{ticket.assignee.full_name}</span>
                      <Avatar name={ticket.assignee.full_name} src={ticket.assignee.avatar_url} size="sm" />
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400 italic">Не назначен</span>
                  )}
                </div>
              </div>
            </Link>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >
                ← Назад
              </Button>
              <span className="text-sm text-gray-500">
                Страница {page} из {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                Вперёд →
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
