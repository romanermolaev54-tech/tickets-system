import { createServerSupabaseClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = createServerSupabaseClient();

  const { data: tickets, error } = await supabase
    .from('tickets')
    .select('id, status, priority, section_id, due_date, created_at, sections(name)');

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  const now = new Date();
  const total = tickets?.length || 0;

  // By status
  const byStatus = ['new', 'in_progress', 'done', 'rejected', 'paused'].map(status => ({
    status,
    count: tickets?.filter(t => t.status === status).length || 0,
  }));

  // By priority
  const byPriority = ['low', 'medium', 'high', 'critical'].map(priority => ({
    priority,
    count: tickets?.filter(t => t.priority === priority).length || 0,
  }));

  // By section
  const sectionMap = new Map<string, { name: string; count: number }>();
  tickets?.forEach(t => {
    const name = (t as any).sections?.name || 'Unknown';
    const existing = sectionMap.get(t.section_id) || { name, count: 0 };
    sectionMap.set(t.section_id, { ...existing, count: existing.count + 1 });
  });
  const bySection = Array.from(sectionMap.entries()).map(([id, { name, count }]) => ({
    section_id: id,
    section_name: name,
    count,
  }));

  // Overdue
  const overdueCount = tickets?.filter(t => {
    const due = new Date(t.due_date);
    return due < now && t.status !== 'done' && t.status !== 'rejected';
  }).length || 0;

  // This week
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thisWeekCreated = tickets?.filter(t => new Date(t.created_at) >= weekAgo).length || 0;
  const thisWeekCompleted = tickets?.filter(t =>
    t.status === 'done' && new Date(t.created_at) >= weekAgo
  ).length || 0;

  return NextResponse.json({
    success: true,
    data: {
      total_tickets: total,
      by_status: byStatus,
      by_section: bySection,
      by_priority: byPriority,
      overdue_count: overdueCount,
      this_week_created: thisWeekCreated,
      this_week_completed: thisWeekCompleted,
      avg_completion_hours: 0,
      recent_tickets: thisWeekCreated,
    },
  });
}
