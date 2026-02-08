'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { StatusBadge } from '@/components/status-badge';
import { PriorityBadge } from '@/components/priority-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  formatDate,
  formatDateTime,
  formatRelativeDate,
  formatTicketNumber,
  isDueDateOverdue,
  getStatusLabel,
  getPriorityLabel,
  getFileIcon,
  formatFileSize,
} from '@/lib/utils';

const STATUS_TRANSITIONS: Record<string, { value: string; label: string }[]> = {
  new: [
    { value: 'in_progress', label: 'Взять в работу' },
    { value: 'rejected', label: 'Отклонить' },
  ],
  in_progress: [
    { value: 'done', label: 'Завершить' },
    { value: 'paused', label: 'Поставить на паузу' },
    { value: 'rejected', label: 'Отклонить' },
  ],
  paused: [
    { value: 'in_progress', label: 'Возобновить' },
    { value: 'rejected', label: 'Отклонить' },
  ],
  done: [
    { value: 'in_progress', label: 'Вернуть в работу' },
  ],
  rejected: [
    { value: 'new', label: 'Переоткрыть' },
  ],
};

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    loadTicket();
    loadComments();
    loadAttachments();
    loadHistory();
    loadUsers();
  }, [ticketId]);

  // Realtime subscription for comments
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`ticket-${ticketId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'comments',
        filter: `ticket_id=eq.${ticketId}`,
      }, () => {
        loadComments();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'tickets',
        filter: `id=eq.${ticketId}`,
      }, () => {
        loadTicket();
        loadHistory();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [ticketId]);

  const loadTicket = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('tickets')
      .select(`
        *,
        section:sections(id, name),
        category:categories(id, name),
        author:profiles!tickets_author_id_fkey(id, full_name, email, avatar_url),
        assignee:profiles!tickets_assignee_id_fkey(id, full_name, email, avatar_url)
      `)
      .eq('id', ticketId)
      .single();

    if (error) {
      toast.error('Заявка не найдена');
      router.push('/tickets');
      return;
    }
    setTicket(data);
    setLoading(false);
  };

  const loadComments = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('comments')
      .select('*, author:profiles!comments_author_id_fkey(id, full_name, avatar_url)')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });
    if (data) setComments(data);
  };

  const loadAttachments = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('attachments')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: false });
    if (data) setAttachments(data);
  };

  const loadHistory = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('ticket_history')
      .select('*, user:profiles!ticket_history_user_id_fkey(full_name)')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: false });
    if (data) setHistory(data);
  };

  const loadUsers = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('is_active', true)
      .order('full_name');
    if (data) setUsers(data);
  };

  const changeStatus = async (newStatus: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('tickets')
      .update({ status: newStatus })
      .eq('id', ticketId);

    if (error) {
      toast.error('Ошибка при изменении статуса');
    } else {
      toast.success(`Статус изменён на "${getStatusLabel(newStatus)}"`);
      loadTicket();
      loadHistory();
    }
  };

  const changeAssignee = async (newAssigneeId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('tickets')
      .update({ assignee_id: newAssigneeId || null })
      .eq('id', ticketId);

    if (error) {
      toast.error('Ошибка при назначении исполнителя');
    } else {
      toast.success('Исполнитель назначен');
      loadTicket();
      loadHistory();
    }
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    const supabase = createClient();

    const { error } = await supabase.from('comments').insert({
      ticket_id: ticketId,
      author_id: profile!.id,
      text: commentText.trim(),
    });

    if (error) {
      toast.error('Ошибка при добавлении комментария');
    } else {
      setCommentText('');
      loadComments();
    }
    setSubmittingComment(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const supabase = createClient();
    const file = e.target.files[0];
    const fileExt = file.name.split('.').pop();
    const filePath = `${profile!.id}/${ticketId}/${Date.now()}.${fileExt}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('attachments')
      .upload(filePath, file);

    if (uploadError) {
      toast.error('Ошибка загрузки файла');
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('attachments').getPublicUrl(uploadData.path);

    const { error } = await supabase.from('attachments').insert({
      ticket_id: ticketId,
      file_name: file.name,
      file_url: publicUrl,
      file_size: file.size,
      file_type: file.type,
      uploaded_by: profile!.id,
    });

    if (!error) {
      toast.success('Файл загружен');
      loadAttachments();
    }
  };

  const canEdit = profile?.role === 'admin' ||
    (profile?.role === 'manager' && ticket?.section_id === profile?.section_id) ||
    ticket?.author_id === profile?.id;

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!ticket) return null;

  const statusActions = STATUS_TRANSITIONS[ticket.status] || [];
  const isOverdue = isDueDateOverdue(ticket.due_date) && ticket.status !== 'done' && ticket.status !== 'rejected';

  const getHistoryLabel = (item: any) => {
    const fieldLabels: Record<string, string> = {
      status: 'Статус',
      priority: 'Приоритет',
      assignee_id: 'Исполнитель',
      title: 'Название',
      due_date: 'Срок',
      ticket: 'Заявка',
    };
    return fieldLabels[item.field_name] || item.field_name;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back + Header */}
      <div>
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
          Назад
        </button>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-mono text-gray-400">
                {formatTicketNumber(ticket.ticket_number)}
              </span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {isOverdue && (
                <Badge variant="destructive">Просрочена</Badge>
              )}
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{ticket.title}</h1>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Описание</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {ticket.description}
              </p>
            </CardContent>
          </Card>

          {/* Status Actions */}
          {canEdit && statusActions.length > 0 && (
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm font-medium text-gray-700 mb-3">Изменить статус:</p>
                <div className="flex flex-wrap gap-2">
                  {statusActions.map((action) => (
                    <Button
                      key={action.value}
                      variant={action.value === 'done' ? 'default' : action.value === 'rejected' ? 'destructive' : 'outline'}
                      size="sm"
                      onClick={() => changeStatus(action.value)}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Attachments */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Вложения ({attachments.length})</CardTitle>
                <label className="cursor-pointer">
                  <input type="file" className="hidden" onChange={handleFileUpload} accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" />
                  <span className="text-sm text-primary-600 hover:underline">+ Добавить</span>
                </label>
              </div>
            </CardHeader>
            <CardContent>
              {attachments.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-3">Нет вложений</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 hover:bg-gray-50 transition-colors"
                    >
                      {att.file_type?.startsWith('image/') ? (
                        <img src={att.file_url} alt={att.file_name} className="h-10 w-10 rounded object-cover" />
                      ) : (
                        <span className="text-2xl">{getFileIcon(att.file_type)}</span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-700 truncate">{att.file_name}</p>
                        <p className="text-xs text-gray-400">{formatFileSize(att.file_size)}</p>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Комментарии ({comments.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <Avatar name={comment.author?.full_name || 'User'} src={comment.author?.avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {comment.author?.full_name}
                      </span>
                      <span className="text-xs text-gray-400">
                        {formatRelativeDate(comment.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-wrap">
                      {comment.text}
                    </p>
                  </div>
                </div>
              ))}

              <Separator />

              {/* Add Comment */}
              <div className="flex gap-3">
                <Avatar name={profile?.full_name || 'User'} src={profile?.avatar_url} size="sm" />
                <div className="flex-1 space-y-2">
                  <Textarea
                    placeholder="Написать комментарий..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    rows={3}
                  />
                  <Button
                    size="sm"
                    onClick={addComment}
                    loading={submittingComment}
                    disabled={!commentText.trim()}
                  >
                    Отправить
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Info Card */}
          <Card>
            <CardContent className="pt-5 space-y-4">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Раздел</p>
                <p className="text-sm text-gray-900 dark:text-white mt-0.5">{ticket.section?.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Категория</p>
                <p className="text-sm text-gray-900 dark:text-white mt-0.5">{ticket.category?.name}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Приоритет</p>
                <div className="mt-1"><PriorityBadge priority={ticket.priority} /></div>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Срок выполнения</p>
                <p className={`text-sm mt-0.5 ${isOverdue ? 'text-red-600 font-semibold' : 'text-gray-900 dark:text-white'}`}>
                  {formatDate(ticket.due_date)}
                  {isOverdue && ' (просрочена)'}
                </p>
              </div>
              <Separator />
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Автор</p>
                <div className="flex items-center gap-2 mt-1">
                  <Avatar name={ticket.author?.full_name} src={ticket.author?.avatar_url} size="sm" />
                  <span className="text-sm text-gray-900 dark:text-white">{ticket.author?.full_name}</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Исполнитель</p>
                {canEdit ? (
                  <Select
                    options={users.map(u => ({ value: u.id, label: u.full_name }))}
                    placeholder="Не назначен"
                    value={ticket.assignee_id || ''}
                    onChange={(e) => changeAssignee(e.target.value)}
                  />
                ) : ticket.assignee ? (
                  <div className="flex items-center gap-2">
                    <Avatar name={ticket.assignee.full_name} src={ticket.assignee.avatar_url} size="sm" />
                    <span className="text-sm text-gray-900 dark:text-white">{ticket.assignee.full_name}</span>
                  </div>
                ) : (
                  <span className="text-sm text-gray-400 italic">Не назначен</span>
                )}
              </div>
              <Separator />
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Создана</p>
                <p className="text-sm text-gray-700 mt-0.5">{formatDateTime(ticket.created_at)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Обновлена</p>
                <p className="text-sm text-gray-700 mt-0.5">{formatRelativeDate(ticket.updated_at)}</p>
              </div>
            </CardContent>
          </Card>

          {/* History */}
          <Card>
            <CardHeader className="pb-2">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="flex items-center justify-between w-full"
              >
                <CardTitle className="text-base">История ({history.length})</CardTitle>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`text-gray-400 transition-transform ${showHistory ? 'rotate-180' : ''}`}
                >
                  <path d="m6 9 6 6 6-6"/>
                </svg>
              </button>
            </CardHeader>
            {showHistory && (
              <CardContent>
                <div className="space-y-3">
                  {history.map((item) => (
                    <div key={item.id} className="flex gap-2 text-xs">
                      <div className="mt-1 h-1.5 w-1.5 rounded-full bg-gray-400 shrink-0" />
                      <div>
                        <p className="text-gray-700 dark:text-gray-300">
                          <span className="font-medium">{item.user?.full_name}</span>{' '}
                          {item.action === 'created' && 'создал(а) заявку'}
                          {item.action === 'status_changed' && (
                            <>изменил(а) статус: {getStatusLabel(item.old_value || '')} → {getStatusLabel(item.new_value || '')}</>
                          )}
                          {item.action === 'assigned' && 'назначил(а) исполнителя'}
                          {item.action === 'updated' && (
                            <>обновил(а) поле «{getHistoryLabel(item)}»</>
                          )}
                        </p>
                        <p className="text-gray-400 mt-0.5">{formatRelativeDate(item.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
