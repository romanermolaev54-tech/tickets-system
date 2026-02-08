import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface Ticket {
  id: string;
  ticket_number: number;
  section_id: string;
  category_id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  due_date: string;
  author_id: string;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
  section?: { name: string };
  category?: { name: string };
  author?: { full_name: string; avatar_url: string | null };
  assignee?: { full_name: string; avatar_url: string | null } | null;
}

interface Section {
  id: string;
  name: string;
  categories: { id: string; name: string; sort_order: number }[];
}

interface TicketsState {
  tickets: Ticket[];
  sections: Section[];
  loading: boolean;
  refreshing: boolean;
  total: number;
  page: number;
  hasMore: boolean;

  filters: {
    status: string;
    priority: string;
    section_id: string;
    search: string;
  };

  loadSections: () => Promise<void>;
  loadTickets: (reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  refreshTickets: () => Promise<void>;
  setFilter: (key: string, value: string) => void;
  clearFilters: () => void;

  createTicket: (data: any) => Promise<{ data?: any; error?: string }>;
  updateTicket: (id: string, data: any) => Promise<{ error?: string }>;
  addComment: (ticketId: string, text: string, userId: string) => Promise<{ error?: string }>;
}

const PER_PAGE = 20;

export const useTicketsStore = create<TicketsState>((set, get) => ({
  tickets: [],
  sections: [],
  loading: false,
  refreshing: false,
  total: 0,
  page: 1,
  hasMore: true,

  filters: {
    status: '',
    priority: '',
    section_id: '',
    search: '',
  },

  loadSections: async () => {
    const { data } = await supabase
      .from('sections')
      .select('id, name, categories(id, name, sort_order)')
      .eq('is_active', true)
      .order('sort_order');

    if (data) {
      const sorted = data.map((s: any) => ({
        ...s,
        categories: s.categories?.sort((a: any, b: any) => a.sort_order - b.sort_order) || [],
      }));
      set({ sections: sorted });
    }
  },

  loadTickets: async (reset = true) => {
    const { filters } = get();
    if (reset) set({ loading: true, page: 1 });

    const page = reset ? 1 : get().page;

    let query = supabase
      .from('tickets')
      .select(
        '*, section:sections(name), category:categories(name), author:profiles!tickets_author_id_fkey(full_name, avatar_url), assignee:profiles!tickets_assignee_id_fkey(full_name, avatar_url)',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.priority) query = query.eq('priority', filters.priority);
    if (filters.section_id) query = query.eq('section_id', filters.section_id);
    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,ticket_number.eq.${parseInt(filters.search) || 0}`);
    }

    const { data, count } = await query;

    if (data) {
      set({
        tickets: reset ? data : [...get().tickets, ...data],
        total: count || 0,
        hasMore: data.length === PER_PAGE,
        loading: false,
        refreshing: false,
        page,
      });
    } else {
      set({ loading: false, refreshing: false });
    }
  },

  loadMore: async () => {
    const { hasMore, loading } = get();
    if (!hasMore || loading) return;

    set({ page: get().page + 1 });
    await get().loadTickets(false);
  },

  refreshTickets: async () => {
    set({ refreshing: true });
    await get().loadTickets(true);
  },

  setFilter: (key, value) => {
    set({
      filters: { ...get().filters, [key]: value },
    });
    get().loadTickets(true);
  },

  clearFilters: () => {
    set({
      filters: { status: '', priority: '', section_id: '', search: '' },
    });
    get().loadTickets(true);
  },

  createTicket: async (data) => {
    const { data: ticket, error } = await supabase
      .from('tickets')
      .insert(data)
      .select()
      .single();

    if (error) return { error: error.message };

    // Refresh list
    get().loadTickets(true);
    return { data: ticket };
  },

  updateTicket: async (id, data) => {
    const { error } = await supabase
      .from('tickets')
      .update(data)
      .eq('id', id);

    if (error) return { error: error.message };

    // Update in local state
    set({
      tickets: get().tickets.map((t) =>
        t.id === id ? { ...t, ...data } : t
      ),
    });
    return {};
  },

  addComment: async (ticketId, text, userId) => {
    const { error } = await supabase.from('comments').insert({
      ticket_id: ticketId,
      author_id: userId,
      text,
    });

    if (error) return { error: error.message };
    return {};
  },
}));
