import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

async function checkSupabaseConnection() {
  console.log('🔧 Checking Supabase Database Connection...\n');

  // Use the corrected connection string format
  const connectionString = process.env.DATABASE_URL || 'postgresql://postgres.fgnklvxmusayxcxvxkux:managementsystem123@aws-0-ap-south-1.pooler.supabase.com:6543/postgres';

  console.log('📡 Connection Details:');
  console.log(`   Host: aws-0-ap-south-1.pooler.supabase.com`);
  console.log(`   Port: 6543 (Pooled)`);
  console.log(`   Database: postgres`);
  console.log(`   User: postgres.fgnklvxmusayxcxvxkux`);
  console.log('');

  try {
    const client = new Client({
      connectionString,
      ssl: {
        rejectUnauthorized: false
      }
    });

    console.log('🔌 Attempting connection...');
    await client.connect();
    
    console.log('✅ Connection successful!');
    
    // Test basic queries
    const version = await client.query('SELECT version()');
    console.log('📊 PostgreSQL Version:', version.rows[0].version.split(' ')[1]);
    
    const dbInfo = await client.query('SELECT current_database(), current_user, current_schema()');
    console.log('🗄️ Database:', dbInfo.rows[0].current_database);
    console.log('👤 User:', dbInfo.rows[0].current_user);
    console.log('📁 Schema:', dbInfo.rows[0].current_schema);
    
    // Check existing tables
    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('\n📋 Existing Tables:');
    if (tables.rows.length > 0) {
      tables.rows.forEach((row, index) => {
        console.log(`   ${index + 1}. ${row.table_name}`);
      });
    } else {
      console.log('   No tables found - ready for fresh deployment');
    }
    
    await client.end();
    console.log('\n🎉 Database connection verified successfully!');
    
    return true;
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.error('\n🔧 Troubleshooting tips:');
    console.error('   1. Check if database credentials are correct');
    console.error('   2. Verify Supabase project is active');
    console.error('   3. Check network connectivity');
    console.error('   4. Ensure database user has proper permissions');
    
    return false;
  }
}

async function testPrismaConnection() {
  console.log('\n🔧 Testing Prisma Database Connection...\n');
  
  try {
    // Try to run a simple Prisma command
    const { exec } = require('child_process');
    const { promisify } = require('util');
    const execAsync = promisify(exec);
    
    const result = await execAsync('npx prisma db push --preview-feature');
    console.log('✅ Prisma schema pushed successfully!');
    console.log(result.stdout);
    
  } catch (error) {
    console.error('❌ Prisma connection failed:', error.message);
    console.log('\n🔧 Attempting schema validation...');
    
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      const validation = await execAsync('npx prisma validate');
      console.log('✅ Prisma schema is valid');
      
    } catch (validationError) {
      console.error('❌ Schema validation failed:', validationError.message);
    }
  }
}

async function main() {
  console.log('🏭 Manufacturing Management System - Database Verification\n');
  console.log('=========================================================\n');

  const connectionSuccess = await checkSupabaseConnection();
  
  if (connectionSuccess) {
    await testPrismaConnection();
    
    console.log('\n📊 Supabase Dashboard Access:');
    console.log('   URL: https://supabase.com/dashboard/project/fgnklvxmusayxcxvxkux');
    console.log('   Database: Table Editor -> View all tables');
    console.log('   SQL Editor: Run custom queries');
    console.log('   API: Auto-generated REST/GraphQL endpoints');
    
    console.log('\n🎯 Next Steps:');
    console.log('   1. ✅ Database connection verified');
    console.log('   2. 🔄 Deploy Prisma schema (if not done)'); 
    console.log('   3. 🏗️ Set up connection pooling optimization');
    console.log('   4. 📈 Configure database monitoring');
    console.log('   5. 🔒 Implement security policies');
  }
}

main().catch(console.error);