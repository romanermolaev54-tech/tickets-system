import { createServerSupabaseClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('sections')
    .select('*, categories(*)')
    .eq('is_active', true)
    .order('sort_order');

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  // Sort categories within sections
  const sorted = data?.map(section => ({
    ...section,
    categories: section.categories
      ?.filter((c: any) => c.is_active)
      .sort((a: any, b: any) => a.sort_order - b.sort_order),
  }));

  return NextResponse.json({ success: true, data: sorted });
}
