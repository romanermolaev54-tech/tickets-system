'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { getRoleLabel, formatDate } from '@/lib/utils';

const ROLE_OPTIONS = [
  { value: 'user', label: 'Сотрудник' },
  { value: 'manager', label: 'Менеджер' },
  { value: 'admin', label: 'Администратор' },
];

export default function AdminUsersPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    loadData();
  }, [profile]);

  const loadData = async () => {
    const supabase = createClient();
    const [usersRes, sectionsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('sections').select('id, name').eq('is_active', true).order('sort_order'),
    ]);
    if (usersRes.data) setUsers(usersRes.data);
    if (sectionsRes.data) setSections(sectionsRes.data);
    setLoading(false);
  };

  const updateUser = async (userId: string, updates: Record<string, any>) => {
    const supabase = createClient();
    const { error } = await supabase.from('profiles').update(updates).eq('id', userId);

    if (error) {
      toast.error('Ошибка обновления');
    } else {
      toast.success('Пользователь обновлён');
      loadData();
    }
  };

  const sectionOptions = [
    { value: '', label: 'Не привязан' },
    ...sections.map(s => ({ value: s.id, label: s.name })),
  ];

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Управление пользователями</h1>
        <p className="text-gray-500 mt-1">Всего: {users.length}</p>
      </div>

      <div className="space-y-3">
        {users.map((user) => (
          <Card key={user.id} className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Avatar name={user.full_name} src={user.avatar_url} size="md" />
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{user.full_name}</p>
                  <p className="text-sm text-gray-500 truncate">{user.email}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Регистрация: {formatDate(user.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="w-40">
                  <Select
                    options={ROLE_OPTIONS}
                    value={user.role}
                    onChange={(e) => updateUser(user.id, { role: e.target.value })}
                  />
                </div>

                {user.role === 'manager' && (
                  <div className="w-48">
                    <Select
                      options={sectionOptions}
                      value={user.section_id || ''}
                      onChange={(e) => updateUser(user.id, { section_id: e.target.value || null })}
                      placeholder="Раздел"
                    />
                  </div>
                )}

                <Button
                  variant={user.is_active ? 'outline' : 'default'}
                  size="sm"
                  onClick={() => updateUser(user.id, { is_active: !user.is_active })}
                >
                  {user.is_active ? 'Деактивировать' : 'Активировать'}
                </Button>

                {!user.is_active && (
                  <Badge variant="destructive">Неактивен</Badge>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
