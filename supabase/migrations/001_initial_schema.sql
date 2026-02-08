-- =============================================
-- Заявки на объектах — Initial Database Schema
-- =============================================

-- 1. ENUMS
-- =============================================

CREATE TYPE user_role AS ENUM ('admin', 'manager', 'user');
CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE ticket_status AS ENUM ('new', 'in_progress', 'done', 'rejected', 'paused');
CREATE TYPE history_action AS ENUM ('created', 'updated', 'status_changed', 'assigned', 'commented', 'file_added');
CREATE TYPE notification_type AS ENUM ('new_ticket', 'status_changed', 'assigned', 'comment', 'due_soon');

-- 2. TABLES
-- =============================================

-- Sections (разделы)
CREATE TABLE sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Categories (категории)
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(section_id, slug)
);

-- Profiles (профили пользователей)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  role user_role DEFAULT 'user',
  section_id UUID REFERENCES sections(id) ON DELETE SET NULL,
  avatar_url TEXT,
  push_token TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Ticket Templates (шаблоны заявок)
CREATE TABLE ticket_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  section_id UUID REFERENCES sections(id) ON DELETE SET NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  title_template VARCHAR(500),
  description_template TEXT,
  priority ticket_priority DEFAULT 'medium',
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tickets (заявки)
CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number SERIAL UNIQUE,
  section_id UUID NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  priority ticket_priority DEFAULT 'medium',
  status ticket_status DEFAULT 'new',
  due_date DATE NOT NULL,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  assignee_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  template_id UUID REFERENCES ticket_templates(id) ON DELETE SET NULL,
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  address TEXT,
  is_quick BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Comments (комментарии)
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Attachments (вложения)
CREATE TABLE attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  file_name VARCHAR(500) NOT NULL,
  file_url TEXT NOT NULL,
  file_size BIGINT,
  file_type VARCHAR(100),
  uploaded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT attachments_parent_check CHECK (ticket_id IS NOT NULL OR comment_id IS NOT NULL)
);

-- Ticket History (история изменений)
CREATE TABLE ticket_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  field_name VARCHAR(100) NOT NULL,
  old_value TEXT,
  new_value TEXT,
  action history_action NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Notifications (уведомления)
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. INDEXES
-- =============================================

CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_tickets_priority ON tickets(priority);
CREATE INDEX idx_tickets_section ON tickets(section_id);
CREATE INDEX idx_tickets_category ON tickets(category_id);
CREATE INDEX idx_tickets_author ON tickets(author_id);
CREATE INDEX idx_tickets_assignee ON tickets(assignee_id);
CREATE INDEX idx_tickets_due_date ON tickets(due_date);
CREATE INDEX idx_tickets_created ON tickets(created_at DESC);
CREATE INDEX idx_tickets_number ON tickets(ticket_number);
CREATE INDEX idx_tickets_section_status ON tickets(section_id, status);
CREATE INDEX idx_tickets_status_priority ON tickets(status, priority);

CREATE INDEX idx_comments_ticket ON comments(ticket_id, created_at);
CREATE INDEX idx_attachments_ticket ON attachments(ticket_id);
CREATE INDEX idx_attachments_comment ON attachments(comment_id);
CREATE INDEX idx_history_ticket ON ticket_history(ticket_id, created_at);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_categories_section ON categories(section_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_section ON profiles(section_id);

-- 4. FUNCTIONS
-- =============================================

-- Auto-create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'user')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Format ticket number as ЗА-000001
CREATE OR REPLACE FUNCTION public.format_ticket_number(num INTEGER)
RETURNS TEXT AS $$
BEGIN
  RETURN 'ЗА-' || LPAD(num::TEXT, 6, '0');
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create notification helper
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_ticket_id UUID,
  p_type notification_type,
  p_title VARCHAR(255),
  p_message TEXT
)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO notifications (user_id, ticket_id, type, title, message)
  VALUES (p_user_id, p_ticket_id, p_type, p_title, p_message)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Track ticket changes
CREATE OR REPLACE FUNCTION public.track_ticket_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Status change
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO ticket_history (ticket_id, user_id, field_name, old_value, new_value, action)
    VALUES (NEW.id, auth.uid(), 'status', OLD.status::TEXT, NEW.status::TEXT, 'status_changed');

    -- Notify author
    IF NEW.author_id != auth.uid() THEN
      PERFORM create_notification(
        NEW.author_id, NEW.id, 'status_changed',
        'Статус заявки изменён',
        'Заявка ' || format_ticket_number(NEW.ticket_number) || ' изменила статус на ' || NEW.status::TEXT
      );
    END IF;
  END IF;

  -- Assignee change
  IF OLD.assignee_id IS DISTINCT FROM NEW.assignee_id THEN
    INSERT INTO ticket_history (ticket_id, user_id, field_name, old_value, new_value, action)
    VALUES (NEW.id, auth.uid(), 'assignee_id', OLD.assignee_id::TEXT, NEW.assignee_id::TEXT, 'assigned');

    -- Notify new assignee
    IF NEW.assignee_id IS NOT NULL AND NEW.assignee_id != auth.uid() THEN
      PERFORM create_notification(
        NEW.assignee_id, NEW.id, 'assigned',
        'Новое назначение',
        'Вам назначена заявка ' || format_ticket_number(NEW.ticket_number) || ': ' || NEW.title
      );
    END IF;
  END IF;

  -- Priority change
  IF OLD.priority IS DISTINCT FROM NEW.priority THEN
    INSERT INTO ticket_history (ticket_id, user_id, field_name, old_value, new_value, action)
    VALUES (NEW.id, auth.uid(), 'priority', OLD.priority::TEXT, NEW.priority::TEXT, 'updated');
  END IF;

  -- Title change
  IF OLD.title IS DISTINCT FROM NEW.title THEN
    INSERT INTO ticket_history (ticket_id, user_id, field_name, old_value, new_value, action)
    VALUES (NEW.id, auth.uid(), 'title', OLD.title, NEW.title, 'updated');
  END IF;

  -- Due date change
  IF OLD.due_date IS DISTINCT FROM NEW.due_date THEN
    INSERT INTO ticket_history (ticket_id, user_id, field_name, old_value, new_value, action)
    VALUES (NEW.id, auth.uid(), 'due_date', OLD.due_date::TEXT, NEW.due_date::TEXT, 'updated');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Track new ticket creation
CREATE OR REPLACE FUNCTION public.track_ticket_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO ticket_history (ticket_id, user_id, field_name, old_value, new_value, action)
  VALUES (NEW.id, NEW.author_id, 'ticket', NULL, NEW.title, 'created');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. TRIGGERS
-- =============================================

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER on_ticket_updated
  BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER on_comment_updated
  BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER on_ticket_changes
  AFTER UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION public.track_ticket_changes();

CREATE TRIGGER on_ticket_created
  AFTER INSERT ON tickets
  FOR EACH ROW EXECUTE FUNCTION public.track_ticket_creation();

-- 6. ROW LEVEL SECURITY
-- =============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user role
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: get current user section
CREATE OR REPLACE FUNCTION public.get_user_section()
RETURNS UUID AS $$
  SELECT section_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES policies
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_admin_update" ON profiles FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin');

CREATE POLICY "profiles_admin_insert" ON profiles FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'admin' OR id = auth.uid());

-- SECTIONS policies
CREATE POLICY "sections_select" ON sections FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "sections_admin_all" ON sections FOR ALL TO authenticated
  USING (get_user_role() = 'admin');

-- CATEGORIES policies
CREATE POLICY "categories_select" ON categories FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "categories_admin_all" ON categories FOR ALL TO authenticated
  USING (get_user_role() = 'admin');

-- TICKETS policies
CREATE POLICY "tickets_select_admin" ON tickets FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

CREATE POLICY "tickets_select_manager" ON tickets FOR SELECT TO authenticated
  USING (
    get_user_role() = 'manager'
    AND section_id = get_user_section()
  );

CREATE POLICY "tickets_select_user" ON tickets FOR SELECT TO authenticated
  USING (
    get_user_role() = 'user'
    AND (author_id = auth.uid() OR assignee_id = auth.uid())
  );

CREATE POLICY "tickets_insert" ON tickets FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "tickets_update_admin" ON tickets FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin');

CREATE POLICY "tickets_update_manager" ON tickets FOR UPDATE TO authenticated
  USING (
    get_user_role() = 'manager'
    AND section_id = get_user_section()
  );

CREATE POLICY "tickets_update_own" ON tickets FOR UPDATE TO authenticated
  USING (
    get_user_role() = 'user'
    AND author_id = auth.uid()
  );

CREATE POLICY "tickets_delete_admin" ON tickets FOR DELETE TO authenticated
  USING (get_user_role() = 'admin');

-- COMMENTS policies
CREATE POLICY "comments_select" ON comments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_id
    )
  );

CREATE POLICY "comments_insert" ON comments FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_id
    )
  );

CREATE POLICY "comments_update_own" ON comments FOR UPDATE TO authenticated
  USING (author_id = auth.uid());

CREATE POLICY "comments_delete_admin" ON comments FOR DELETE TO authenticated
  USING (get_user_role() = 'admin' OR author_id = auth.uid());

-- ATTACHMENTS policies
CREATE POLICY "attachments_select" ON attachments FOR SELECT TO authenticated
  USING (
    ticket_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_id
    )
    OR
    comment_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM comments c
      JOIN tickets t ON t.id = c.ticket_id
      WHERE c.id = comment_id
    )
  );

CREATE POLICY "attachments_insert" ON attachments FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid());

CREATE POLICY "attachments_delete" ON attachments FOR DELETE TO authenticated
  USING (uploaded_by = auth.uid() OR get_user_role() = 'admin');

-- TICKET_HISTORY policies
CREATE POLICY "history_select" ON ticket_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tickets t WHERE t.id = ticket_id
    )
  );

CREATE POLICY "history_insert" ON ticket_history FOR INSERT TO authenticated
  WITH CHECK (true);

-- TICKET_TEMPLATES policies
CREATE POLICY "templates_select" ON ticket_templates FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "templates_insert" ON ticket_templates FOR INSERT TO authenticated
  WITH CHECK (get_user_role() IN ('admin', 'manager'));

CREATE POLICY "templates_update" ON ticket_templates FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' OR created_by = auth.uid());

CREATE POLICY "templates_delete" ON ticket_templates FOR DELETE TO authenticated
  USING (get_user_role() = 'admin' OR created_by = auth.uid());

-- NOTIFICATIONS policies
CREATE POLICY "notifications_select" ON notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications_update" ON notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications_insert" ON notifications FOR INSERT TO authenticated
  WITH CHECK (true);

-- 7. STORAGE
-- =============================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'attachments',
  'attachments',
  true,
  52428800, -- 50MB
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain', 'application/zip']
);

CREATE POLICY "attachments_storage_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'attachments');

CREATE POLICY "attachments_storage_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'attachments');

CREATE POLICY "attachments_storage_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'attachments' AND (auth.uid()::TEXT = (storage.foldername(name))[1] OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')));

-- 8. SEED DATA
-- =============================================

-- Sections
INSERT INTO sections (name, slug, sort_order) VALUES
  ('Слаботочное оборудование', 'weak-current', 1),
  ('Проектирование', 'design', 2),
  ('Закупки', 'procurement', 3);

-- Categories for Слаботочное оборудование
INSERT INTO categories (section_id, name, slug, sort_order) VALUES
  ((SELECT id FROM sections WHERE slug = 'weak-current'), 'Антикражные рамки', 'anti-theft-gates', 1),
  ((SELECT id FROM sections WHERE slug = 'weak-current'), 'Видеонаблюдение', 'video-surveillance', 2),
  ((SELECT id FROM sections WHERE slug = 'weak-current'), 'Музыка', 'music', 3),
  ((SELECT id FROM sections WHERE slug = 'weak-current'), 'Телевизоры', 'tvs', 4);

-- Categories for Проектирование
INSERT INTO categories (section_id, name, slug, sort_order) VALUES
  ((SELECT id FROM sections WHERE slug = 'design'), 'Изменение действующей планировки: свет', 'layout-change-light', 1),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Изменение действующей планировки: торговое оборудование', 'layout-change-equipment', 2),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Создание новой планировки: свет', 'new-layout-light', 3),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Создание новой планировки: торговое оборудование', 'new-layout-equipment', 4),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Заказ оборудования', 'equipment-order', 5),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Изменение/создание проекта АР', 'project-ar', 6),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Изменение/создание проекта ЭОМ', 'project-eom', 7),
  ((SELECT id FROM sections WHERE slug = 'design'), 'Изменение/создание проекта ОВиК', 'project-ovik', 8);

-- 9. REALTIME
-- =============================================

ALTER PUBLICATION supabase_realtime ADD TABLE tickets;
ALTER PUBLICATION supabase_realtime ADD TABLE comments;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
