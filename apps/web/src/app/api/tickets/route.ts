import { createServerSupabaseClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  const { searchParams } = new URL(request.url);

  const page = parseInt(searchParams.get('page') || '1');
  const perPage = parseInt(searchParams.get('per_page') || '20');
  const status = searchParams.get('status');
  const priority = searchParams.get('priority');
  const sectionId = searchParams.get('section_id');
  const search = searchParams.get('search');
  const sortBy = searchParams.get('sort_by') || 'created_at';
  const sortOrder = searchParams.get('sort_order') === 'asc';

  let query = supabase
    .from('tickets')
    .select(
      '*, section:sections(name), category:categories(name), author:profiles!tickets_author_id_fkey(full_name, avatar_url), assignee:profiles!tickets_assignee_id_fkey(full_name, avatar_url)',
      { count: 'exact' }
    )
    .order(sortBy, { ascending: sortOrder })
    .range((page - 1) * perPage, page * perPage - 1);

  if (status) query = query.eq('status', status);
  if (priority) query = query.eq('priority', priority);
  if (sectionId) query = query.eq('section_id', sectionId);
  if (search) {
    query = query.or(`title.ilike.%${search}%,ticket_number.eq.${parseInt(search) || 0}`);
  }

  const { data, count, error } = await query;

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    data,
    total: count,
    page,
    per_page: perPage,
    total_pages: Math.ceil((count || 0) / perPage),
  });
}

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  const body = await request.json();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('tickets')
    .insert({
      ...body,
      author_id: user.id,
    })
    .select('*, section:sections(name), category:categories(name)')
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, data }, { status: 201 });
}
