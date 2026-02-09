/**
 * Create test users via Supabase Auth Admin API
 */
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ronmkdiddwxugmzboslp.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SERVICE_KEY) {
  console.error('❌ Set SUPABASE_SERVICE_ROLE_KEY environment variable');
  console.error('   Usage: SUPABASE_SERVICE_ROLE_KEY=your_key node create-test-users.js');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const TEST_PASSWORD = 'TestPass123!';

const users = [
  {
    email: 'r.ermolaev@kari.com',
    full_name: 'Роман Ермолаев',
    role: 'admin',
    phone: '+7 (999) 111-22-33'
  },
  {
    email: 'romanermolaev4@bk.ru',
    full_name: 'Иван Петров',
    role: 'manager',
    phone: '+7 (999) 444-55-66'
  },
  {
    email: 'romanermolaev54@gmail.com',
    full_name: 'Алексей Сидоров',
    role: 'user',
    phone: '+7 (999) 777-88-99'
  }
];

async function createUsers() {
  console.log('🔧 Creating test users...\n');

  for (const user of users) {
    console.log(`📧 Creating: ${user.email} (${user.role})...`);

    // Create user via Auth Admin API
    const { data, error } = await supabase.auth.admin.createUser({
      email: user.email,
      password: TEST_PASSWORD,
      email_confirm: true, // auto-confirm email
      user_metadata: {
        full_name: user.full_name,
        role: user.role
      }
    });

    if (error) {
      if (error.message.includes('already been registered')) {
        console.log(`  ⚠️ User already exists, updating...`);

        // Get existing user
        const { data: { users: existingUsers } } = await supabase.auth.admin.listUsers();
        const existing = existingUsers.find(u => u.email === user.email);

        if (existing) {
          // Update user
          await supabase.auth.admin.updateUserById(existing.id, {
            password: TEST_PASSWORD,
            email_confirm: true,
            user_metadata: {
              full_name: user.full_name,
              role: user.role
            }
          });
          console.log(`  ✅ Updated: ${existing.id}`);

          // Update profile if profiles table exists
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert({
              id: existing.id,
              email: user.email,
              full_name: user.full_name,
              role: user.role,
              phone: user.phone,
              is_active: true
            }, { onConflict: 'id' });

          if (profileError) {
            console.log(`  ℹ️ Profile update: ${profileError.message.substring(0, 80)}`);
          } else {
            console.log(`  ✅ Profile updated`);
          }
        }
      } else {
        console.log(`  ❌ Error: ${error.message}`);
      }
    } else {
      console.log(`  ✅ Created: ${data.user.id}`);

      // Update profile with role (the trigger creates profile but with default role)
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: data.user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          phone: user.phone,
          is_active: true
        }, { onConflict: 'id' });

      if (profileError) {
        console.log(`  ℹ️ Profile: ${profileError.message.substring(0, 80)}`);
      } else {
        console.log(`  ✅ Profile set to ${user.role}`);
      }
    }

    console.log('');
  }

  console.log('═══════════════════════════════════════');
  console.log('📋 Test credentials (password for all): ' + TEST_PASSWORD);
  console.log('═══════════════════════════════════════');
  console.log('Admin:    r.ermolaev@kari.com');
  console.log('Manager:  romanermolaev4@bk.ru');
  console.log('User:     romanermolaev54@gmail.com');
  console.log('═══════════════════════════════════════');
}

createUsers().catch(console.error);
