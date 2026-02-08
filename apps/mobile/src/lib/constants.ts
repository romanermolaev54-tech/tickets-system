export const STATUS_LABELS: Record<string, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  done: 'Выполнена',
  rejected: 'Отклонена',
  paused: 'На паузе',
};

export const PRIORITY_LABELS: Record<string, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  critical: 'Критический',
};

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Администратор',
  manager: 'Менеджер',
  user: 'Сотрудник',
};

export const STATUS_COLORS: Record<string, string> = {
  new: '#3b82f6',
  in_progress: '#f59e0b',
  done: '#22c55e',
  rejected: '#ef4444',
  paused: '#6b7280',
};

export const STATUS_BG_COLORS: Record<string, string> = {
  new: '#eff6ff',
  in_progress: '#fffbeb',
  done: '#f0fdf4',
  rejected: '#fef2f2',
  paused: '#f9fafb',
};

export const PRIORITY_COLORS: Record<string, string> = {
  low: '#64748b',
  medium: '#3b82f6',
  high: '#f97316',
  critical: '#ef4444',
};

export const PRIORITY_BG_COLORS: Record<string, string> = {
  low: '#f8fafc',
  medium: '#eff6ff',
  high: '#fff7ed',
  critical: '#fef2f2',
};

export const COLORS = {
  primary: '#2563eb',
  primaryLight: '#eff6ff',
  background: '#f8fafc',
  white: '#ffffff',
  text: '#1e293b',
  textSecondary: '#64748b',
  textMuted: '#94a3b8',
  border: '#e2e8f0',
  danger: '#ef4444',
  success: '#22c55e',
};

export function formatTicketNumber(num: number): string {
  return `ЗА-${String(num).padStart(6, '0')}`;
}
