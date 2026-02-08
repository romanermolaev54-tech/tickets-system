// =============================================
// Database Types — Заявки на объектах
// =============================================

export type UserRole = 'admin' | 'manager' | 'user';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus = 'new' | 'in_progress' | 'done' | 'rejected' | 'paused';
export type HistoryAction = 'created' | 'updated' | 'status_changed' | 'assigned' | 'commented' | 'file_added';
export type NotificationType = 'new_ticket' | 'status_changed' | 'assigned' | 'comment' | 'due_soon';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  section_id: string | null;
  avatar_url: string | null;
  push_token: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Section {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  section_id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  section?: Section;
}

export interface Ticket {
  id: string;
  ticket_number: number;
  section_id: string;
  category_id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  due_date: string;
  author_id: string;
  assignee_id: string | null;
  template_id: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  is_quick: boolean;
  created_at: string;
  updated_at: string;
  section?: Section;
  category?: Category;
  author?: Profile;
  assignee?: Profile | null;
  comments?: Comment[];
  attachments?: Attachment[];
  history?: TicketHistory[];
}

export interface Comment {
  id: string;
  ticket_id: string;
  author_id: string;
  text: string;
  created_at: string;
  updated_at: string;
  author?: Profile;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  ticket_id: string | null;
  comment_id: string | null;
  file_name: string;
  file_url: string;
  file_size: number | null;
  file_type: string | null;
  uploaded_by: string;
  created_at: string;
}

export interface TicketHistory {
  id: string;
  ticket_id: string;
  user_id: string;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  action: HistoryAction;
  created_at: string;
  user?: Profile;
}

export interface TicketTemplate {
  id: string;
  name: string;
  section_id: string | null;
  category_id: string | null;
  title_template: string | null;
  description_template: string | null;
  priority: TicketPriority;
  created_by: string;
  is_active: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  ticket_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  ticket?: Ticket;
}
