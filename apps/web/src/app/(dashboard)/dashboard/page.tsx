'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { StatsCard } from '@/components/stats-card';
import { StatusBadge } from '@/components/status-badge';
import { PriorityBadge } from '@/components/priority-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatTicketNumber, isDueDateOverdue } from '@/lib/utils';

interface Stats {
  total: number;
  newCount: number;
  inProgress: number;
  done: number;
  overdue: number;
  bySection: { name: string; count: number }[];
}

export default function DashboardPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [overdueTickets, setOverdueTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, [profile]);

  const loadDashboard = async () => {
    if (!profile) return;
    const supabase = createClient();

    try {
      // Load all tickets visible to user
      const { data: tickets } = await supabase
        .from('tickets')
        .select('*, section:sections(name), category:categories(name), author:profiles!tickets_author_id_fkey(full_name), assignee:profiles!tickets_assignee_id_fkey(full_name)')
        .order('created_at', { ascending: false });

      if (tickets) {
        const total = tickets.length;
        const newCount = tickets.filter(t => t.status === 'new').length;
        const inProgress = tickets.filter(t => t.status === 'in_progress').length;
        const done = tickets.filter(t => t.status === 'done').length;
        const overdue = tickets.filter(t =>
          isDueDateOverdue(t.due_date) && t.status !== 'done' && t.status !== 'rejected'
        ).length;

        // Group by section
        const sectionMap = new Map<string, number>();
        tickets.forEach(t => {
          const name = t.section?.name || 'Без раздела';
          sectionMap.set(name, (sectionMap.get(name) || 0) + 1);
        });
        const bySection = Array.from(sectionMap.entries()).map(([name, count]) => ({ name, count }));

        setStats({ total, newCount, inProgress, done, overdue, bySection });
        setRecentTickets(tickets.slice(0, 5));
        setOverdueTickets(
          tickets
            .filter(t => isDueDateOverdue(t.due_date) && t.status !== 'done' && t.status !== 'rejected')
            .slice(0, 5)
        );
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Добро пожаловать, {profile?.full_name?.split(' ')[0]}!
        </h1>
        <p className="text-gray-500 mt-1">Обзор заявок и статистика</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Всего заявок"
          value={stats?.total || 0}
          color="bg-primary-100 text-primary-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>}
        />
        <StatsCard
          title="Новые"
          value={stats?.newCount || 0}
          color="bg-blue-100 text-blue-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>}
        />
        <StatsCard
          title="В работе"
          value={stats?.inProgress || 0}
          color="bg-amber-100 text-amber-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/></svg>}
        />
        <StatsCard
          title="Выполнены"
          value={stats?.done || 0}
          color="bg-green-100 text-green-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>}
        />
        <StatsCard
          title="Просрочены"
          value={stats?.overdue || 0}
          color="bg-red-100 text-red-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Tickets */}
        {overdueTickets.length > 0 && (
          <Card className="border-red-200 bg-red-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-red-700">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
                Просроченные заявки
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {overdueTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/tickets/${ticket.id}`}
                    className="flex items-center justify-between rounded-lg bg-white p-3 hover:shadow-sm transition-shadow border border-red-100"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-gray-400">
                          {formatTicketNumber(ticket.ticket_number)}
                        </span>
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                      <p className="text-sm font-medium text-gray-900 truncate mt-1">
                        {ticket.title}
                      </p>
                    </div>
                    <span className="text-xs text-red-600 font-medium whitespace-nowrap ml-3">
                      {formatDate(ticket.due_date)}
                    </span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Tickets */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Последние заявки</CardTitle>
              <Link href="/tickets" className="text-sm text-primary-600 hover:underline">
                Все заявки →
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTickets.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-6">Заявок пока нет</p>
              ) : (
                recentTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/tickets/${ticket.id}`}
                    className="flex items-center justify-between rounded-lg border border-gray-100 p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-gray-400">
                          {formatTicketNumber(ticket.ticket_number)}
                        </span>
                        <StatusBadge status={ticket.status} />
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                      <p className="text-sm font-medium text-gray-900 truncate mt-1">
                        {ticket.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {ticket.section?.name} • {ticket.author?.full_name}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap ml-3">
                      {formatDate(ticket.created_at)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* By Section */}
        {stats?.bySection && stats.bySection.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">По разделам</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.bySection.map((section) => (
                  <div key={section.name} className="flex items-center justify-between">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{section.name}</span>
                    <div className="flex items-center gap-3">
                      <div className="h-2 rounded-full bg-gray-100 w-32 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary-500"
                          style={{ width: `${Math.min((section.count / stats.total) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white w-8 text-right">
                        {section.count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
