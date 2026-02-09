/**
 * Setup profiles for existing test users after migration is complete
 * Run this AFTER the SQL migration has been executed
 */
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ronmkdiddwxugmzboslp.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_KEY) {
  console.error('❌ Set SUPABASE_SERVICE_ROLE_KEY environment variable');
  console.error('   Usage: SUPABASE_SERVICE_ROLE_KEY=your_key node setup-profiles.js');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function setupProfiles() {
  console.log('🔍 Checking if tables exist...');

  // Check if profiles table exists
  const { data: tables, error: tablesError } = await supabase
    .from('profiles')
    .select('id')
    .limit(1);

  if (tablesError && tablesError.message.includes('not found')) {
    console.log('❌ Tables not found! Please run the SQL migration first.');
    console.log('   Open: https://supabase.com/dashboard/project/ronmkdiddwxugmzboslp/sql/new');
    console.log('   Paste the SQL from: supabase/migrations/001_initial_schema.sql');
    console.log('   Click "Run"');
    process.exit(1);
  }

  console.log('✅ Tables exist!\n');

  // Get all auth users
  const { data: { users }, error: usersError } = await supabase.auth.admin.listUsers();
  if (usersError) {
    console.log('❌ Error listing users:', usersError.message);
    process.exit(1);
  }

  console.log(`📋 Found ${users.length} auth users\n`);

  // Get sections for assignment
  const { data: sections } = await supabase.from('sections').select('id, name');
  console.log('📦 Sections:', sections?.map(s => s.name).join(', ') || 'none');
  console.log('');

  const roleMap = {
    'r.ermolaev@kari.com': 'admin',
    'romanermolaev4@bk.ru': 'manager',
    'romanermolaev54@gmail.com': 'user'
  };

  const nameMap = {
    'r.ermolaev@kari.com': 'Роман Ермолаев',
    'romanermolaev4@bk.ru': 'Иван Петров',
    'romanermolaev54@gmail.com': 'Алексей Сидоров'
  };

  for (const user of users) {
    const role = roleMap[user.email] || 'user';
    const fullName = nameMap[user.email] || user.user_metadata?.full_name || user.email.split('@')[0];

    console.log(`👤 ${user.email} → ${role}`);

    const profileData = {
      id: user.id,
      email: user.email,
      full_name: fullName,
      role: role,
      is_active: true,
      phone: user.user_metadata?.phone || null
    };

    // Assign manager to first section
    if (role === 'manager' && sections && sections.length > 0) {
      profileData.section_id = sections[0].id;
      console.log(`  📌 Assigned to section: ${sections[0].name}`);
    }

    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert(profileData, { onConflict: 'id' });

    if (upsertError) {
      console.log(`  ❌ Error: ${upsertError.message}`);
    } else {
      console.log(`  ✅ Profile created/updated`);
    }
  }

  // Verify
  console.log('\n📋 Final profiles:');
  const { data: profiles } = await supabase
    .from('profiles')
    .select('email, full_name, role, is_active')
    .order('role');

  if (profiles) {
    profiles.forEach(p => {
      console.log(`  ${p.role.padEnd(10)} | ${p.email.padEnd(30)} | ${p.full_name}`);
    });
  }

  // Check sections data
  console.log('\n📦 Sections and categories:');
  const { data: sectionsFull } = await supabase
    .from('sections')
    .select('name, categories(name)')
    .order('sort_order');

  if (sectionsFull) {
    sectionsFull.forEach(s => {
      console.log(`  📂 ${s.name}`);
      if (s.categories) {
        s.categories.forEach(c => console.log(`     └─ ${c.name}`));
      }
    });
  }

  console.log('\n✅ Setup complete!');
  console.log('\n═══════════════════════════════════════');
  console.log('🌐 Web: https://web-tawny-two-76.vercel.app');
  console.log('📋 Password for all: TestPass123!');
  console.log('═══════════════════════════════════════');
}

setupProfiles().catch(console.error);
