import { TicketStatus, TicketPriority, UserRole } from '../types/database';

// =============================================
// Russian Labels
// =============================================

export const STATUS_LABELS: Record<TicketStatus, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  done: 'Выполнена',
  rejected: 'Отклонена',
  paused: 'На паузе',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Администратор',
  manager: 'Менеджер',
  user: 'Сотрудник',
};

// =============================================
// Colors
// =============================================

export const STATUS_COLORS: Record<TicketStatus, string> = {
  new: '#3b82f6',
  in_progress: '#f59e0b',
  done: '#22c55e',
  rejected: '#ef4444',
  paused: '#6b7280',
};

export const STATUS_BG_COLORS: Record<TicketStatus, string> = {
  new: '#eff6ff',
  in_progress: '#fffbeb',
  done: '#f0fdf4',
  rejected: '#fef2f2',
  paused: '#f9fafb',
};

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: '#64748b',
  medium: '#3b82f6',
  high: '#f97316',
  critical: '#ef4444',
};

export const PRIORITY_BG_COLORS: Record<TicketPriority, string> = {
  low: '#f8fafc',
  medium: '#eff6ff',
  high: '#fff7ed',
  critical: '#fef2f2',
};

// =============================================
// Tailwind class mappings
// =============================================

export const STATUS_BADGE_CLASSES: Record<TicketStatus, string> = {
  new: 'bg-blue-100 text-blue-700 border-blue-200',
  in_progress: 'bg-amber-100 text-amber-700 border-amber-200',
  done: 'bg-green-100 text-green-700 border-green-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
  paused: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const PRIORITY_BADGE_CLASSES: Record<TicketPriority, string> = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-blue-100 text-blue-700 border-blue-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  critical: 'bg-red-100 text-red-700 border-red-200',
};

// =============================================
// History Action Labels
// =============================================

export const HISTORY_ACTION_LABELS: Record<string, string> = {
  created: 'Создана заявка',
  updated: 'Обновлено поле',
  status_changed: 'Изменён статус',
  assigned: 'Назначен исполнитель',
  commented: 'Добавлен комментарий',
  file_added: 'Добавлен файл',
};

export const FIELD_LABELS: Record<string, string> = {
  title: 'Название',
  description: 'Описание',
  status: 'Статус',
  priority: 'Приоритет',
  assignee_id: 'Исполнитель',
  due_date: 'Срок выполнения',
  section_id: 'Раздел',
  category_id: 'Категория',
  ticket: 'Заявка',
};

// =============================================
// Notification Type Labels
// =============================================

export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  new_ticket: 'Новая заявка',
  status_changed: 'Статус изменён',
  assigned: 'Назначение',
  comment: 'Комментарий',
  due_soon: 'Срок истекает',
};
