'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const PRIORITY_OPTIONS = [
  { value: 'low', label: '🟢 Низкий' },
  { value: 'medium', label: '🔵 Средний' },
  { value: 'high', label: '🟠 Высокий' },
  { value: 'critical', label: '🔴 Критический' },
];

export default function CreateTicketPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sections, setSections] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Form state
  const [sectionId, setSectionId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (sectionId) {
      const section = sections.find(s => s.id === sectionId);
      setCategories(section?.categories || []);
      setCategoryId('');
    }
  }, [sectionId, sections]);

  const loadData = async () => {
    const supabase = createClient();

    const [sectionsRes, usersRes] = await Promise.all([
      supabase
        .from('sections')
        .select('id, name, categories(id, name, sort_order)')
        .eq('is_active', true)
        .order('sort_order'),
      supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('is_active', true)
        .order('full_name'),
    ]);

    if (sectionsRes.data) setSections(sectionsRes.data);
    if (usersRes.data) setUsers(usersRes.data);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!sectionId || !categoryId || !title || !description || !dueDate) {
      toast.error('Заполните все обязательные поля');
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      // Create ticket
      const { data: ticket, error } = await supabase
        .from('tickets')
        .insert({
          section_id: sectionId,
          category_id: categoryId,
          title,
          description,
          priority,
          due_date: dueDate,
          assignee_id: assigneeId || null,
          author_id: profile!.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Upload files
      if (files.length > 0 && ticket) {
        for (const file of files) {
          const fileExt = file.name.split('.').pop();
          const filePath = `${profile!.id}/${ticket.id}/${Date.now()}.${fileExt}`;

          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('attachments')
            .upload(filePath, file);

          if (!uploadError && uploadData) {
            const { data: { publicUrl } } = supabase.storage
              .from('attachments')
              .getPublicUrl(uploadData.path);

            await supabase.from('attachments').insert({
              ticket_id: ticket.id,
              file_name: file.name,
              file_url: publicUrl,
              file_size: file.size,
              file_type: file.type,
              uploaded_by: profile!.id,
            });
          }
        }
      }

      toast.success('Заявка создана успешно!');
      router.push(`/tickets/${ticket.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Ошибка при создании заявки');
    } finally {
      setLoading(false);
    }
  };

  const sectionOptions = sections.map(s => ({ value: s.id, label: s.name }));
  const categoryOptions = categories
    .sort((a: any, b: any) => a.sort_order - b.sort_order)
    .map((c: any) => ({ value: c.id, label: c.name }));
  const userOptions = users.map(u => ({ value: u.id, label: `${u.full_name} (${u.role === 'admin' ? 'Админ' : u.role === 'manager' ? 'Менеджер' : 'Сотрудник'})` }));

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Создать заявку</h1>
        <p className="text-gray-500 mt-1">Заполните форму для создания новой заявки</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Информация о заявке</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Section */}
            <div className="space-y-2">
              <Label required>Раздел</Label>
              <Select
                options={sectionOptions}
                placeholder="Выберите раздел"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                required
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label required>Категория</Label>
              <Select
                options={categoryOptions}
                placeholder={sectionId ? 'Выберите категорию' : 'Сначала выберите раздел'}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={!sectionId}
                required
              />
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label required>Название заявки</Label>
              <Input
                placeholder="Краткое описание проблемы или задачи"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={500}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label required>Подробное описание</Label>
              <Textarea
                placeholder="Опишите подробно, что необходимо сделать..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={5}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Priority */}
              <div className="space-y-2">
                <Label required>Приоритет</Label>
                <Select
                  options={PRIORITY_OPTIONS}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              </div>

              {/* Due Date */}
              <div className="space-y-2">
                <Label required>Срок выполнения</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            {/* Assignee */}
            <div className="space-y-2">
              <Label>Исполнитель</Label>
              <Select
                options={userOptions}
                placeholder="Выберите исполнителя (опционально)"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              />
            </div>

            {/* Files */}
            <div className="space-y-2">
              <Label>Файлы / Фотографии</Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-400 mb-2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>
                  </svg>
                  <p className="text-sm text-gray-600">
                    Нажмите для загрузки или перетащите файлы
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Фото, PDF, Word, Excel до 50МБ
                  </p>
                </label>
              </div>
              {files.length > 0 && (
                <div className="mt-2 space-y-1">
                  {files.map((file, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>
                      <span className="truncate flex-1">{file.name}</span>
                      <span className="text-xs text-gray-400">{(file.size / 1024).toFixed(0)} КБ</span>
                      <button
                        type="button"
                        onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                        className="text-red-500 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-4">
              <Button type="submit" loading={loading} className="flex-1">
                Создать заявку
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Отмена
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
