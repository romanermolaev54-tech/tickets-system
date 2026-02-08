import { TicketPriority, TicketStatus } from './database';

// =============================================
// API Request/Response Types
// =============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

// Ticket Requests
export interface CreateTicketRequest {
  section_id: string;
  category_id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  due_date: string;
  assignee_id?: string | null;
  template_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  is_quick?: boolean;
}

export interface UpdateTicketRequest {
  title?: string;
  description?: string;
  section_id?: string;
  category_id?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  due_date?: string;
  assignee_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
}

// Comment Requests
export interface CreateCommentRequest {
  text: string;
}

// Filter Types
export interface TicketFilters {
  section_id?: string;
  category_id?: string;
  status?: TicketStatus | TicketStatus[];
  priority?: TicketPriority | TicketPriority[];
  assignee_id?: string;
  author_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  due_date_from?: string;
  due_date_to?: string;
  is_overdue?: boolean;
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

// Dashboard Types
export interface StatusCount {
  status: TicketStatus;
  count: number;
}

export interface SectionCount {
  section_id: string;
  section_name: string;
  count: number;
}

export interface PriorityCount {
  priority: TicketPriority;
  count: number;
}

export interface DashboardStats {
  total_tickets: number;
  by_status: StatusCount[];
  by_section: SectionCount[];
  by_priority: PriorityCount[];
  overdue_count: number;
  avg_completion_hours: number;
  recent_tickets: number;
  this_week_created: number;
  this_week_completed: number;
}

// Template Requests
export interface CreateTemplateRequest {
  name: string;
  section_id?: string;
  category_id?: string;
  title_template?: string;
  description_template?: string;
  priority?: TicketPriority;
}

// User Management
export interface UpdateUserRoleRequest {
  role: 'admin' | 'manager' | 'user';
  section_id?: string | null;
  is_active?: boolean;
}

// Auth
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
}
