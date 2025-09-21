const dotenv = require('dotenv');
dotenv.config();

console.log('🔍 Debugging Database Environment Variables');
console.log('==========================================');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('SUPABASE_ANON_KEY:', process.env.SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing');
console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing');
console.log('REDIS_URL:', process.env.REDIS_URL ? '✅ Set' : '❌ Missing');
console.log('');

// Test if the URL is valid
try {
  const url = new URL(process.env.DATABASE_URL.replace('postgresql://', 'http://'));
  console.log('✅ URL parsing test passed');
  console.log('Host:', url.hostname);
  console.log('Port:', url.port);
  console.log('Username:', url.username);
  console.log('Password length:', url.password ? url.password.length : 0);
} catch (error) {
  console.log('❌ URL parsing failed:', error.message);
  console.log('Raw URL:', JSON.stringify(process.env.DATABASE_URL));
}