// ========================================
// SUPABASE CONFIGURATION
// ========================================

// Your Supabase configuration
const SUPABASE_URL = 'https://buhqamegawfwutdflsfz.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_gxvHXpoPS8XgE6hrTnFLcg_9dMLArAt';

// Initialize Supabase client
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('✅ Supabase initialized successfully!');
console.log('✅ Project URL:', SUPABASE_URL);