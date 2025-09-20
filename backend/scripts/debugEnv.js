const dotenv = require('dotenv');
dotenv.config();

console.log('🔍 Debugging Prisma Environment Variables');
console.log('========================================');
console.log('DATABASE_URL:', process.env.DATABASE_URL);
console.log('DIRECT_URL:', process.env.DIRECT_URL);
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