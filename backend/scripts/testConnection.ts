import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function testSupabaseConnection() {
  console.log('🔧 Testing Supabase Connection with Correct Credentials\n');
  console.log('===================================================\n');

  const connectionString = process.env.DIRECT_URL;
  console.log('📡 Connection Details:');
  console.log(`   Host: db.fgnklvxmusayxcxvxkux.supabase.co`);
  console.log(`   Port: 5432 (Direct)`);
  console.log(`   Database: postgres`);
  console.log(`   User: postgres`);
  console.log(`   Password: ********!@#\n`);

  const client = new Client({
    connectionString,
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    console.log('🔌 Attempting connection...');
    await client.connect();
    console.log('✅ Connection successful!\n');

    // Test basic queries
    const version = await client.query('SELECT version()');
    console.log('📊 PostgreSQL Version:', version.rows[0].version.split(' ')[1]);
    
    const dbInfo = await client.query('SELECT current_database(), current_user, current_schema()');
    console.log('🗄️ Database:', dbInfo.rows[0].current_database);
    console.log('👤 User:', dbInfo.rows[0].current_user);
    console.log('📁 Schema:', dbInfo.rows[0].current_schema);

    // Check for existing tables
    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    console.log(`\n📋 Current Tables (${tables.rows.length} found):`);
    if (tables.rows.length > 0) {
      tables.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.table_name}`);
      });
    } else {
      console.log('   No tables found - ready for schema deployment');
    }

    // Test permissions
    console.log('\n🔐 Testing permissions...');
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      console.log('✅ Extension creation: ALLOWED');
    } catch (error: any) {
      console.log('❌ Extension creation:', error.message);
    }

    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS test_permissions (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name VARCHAR(50),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await client.query('DROP TABLE IF EXISTS test_permissions');
      console.log('✅ Table creation/deletion: ALLOWED');
    } catch (error: any) {
      console.log('❌ Table operations:', error.message);
    }

    await client.end();
    console.log('\n🎉 Database connection verified successfully!');
    return true;

  } catch (error: any) {
    console.error('❌ Connection failed:', error.message);
    console.log('\n🔧 Error details:');
    console.log('   Code:', error.code);
    console.log('   Detail:', error.detail || 'No additional details');
    
    await client.end().catch(() => {}); // Ignore cleanup errors
    return false;
  }
}

testSupabaseConnection().then(success => {
  if (success) {
    console.log('\n✅ NEXT STEP: Ready to deploy Prisma schema!');
    console.log('   Run: npx prisma db push');
  } else {
    console.log('\n❌ Fix connection issues before proceeding.');
  }
});