const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '../.env' });

console.log('🔑 JWT_SECRET loaded:', process.env.JWT_SECRET ? '✅ Found' : '❌ Missing');

// Import our new session and RBAC managers
const SessionCacheManager = require('./src/services/SessionCacheManager');
const ManufacturingService = require('./src/services/ManufacturingService');
const { 
  authenticateToken, 
  requireRole, 
  requirePermission,
  rateLimitByIP,
  sessionManager
} = require('./src/middleware/rbacMiddleware');

const app = express();
const PORT = 3010;

// Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-authentication';
const GMAIL_USER = 'nutalapatisrikrishna85@gmail.com';
const GMAIL_APP_PASSWORD = 'srby gwoe hwbe inov'; 

// Supabase Configuration
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://fgnklvxmusayxcxvxkux.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnbmtsdnhtdXNheXhjeHZ4a3V4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzM5NjExMiwiZXhwIjoyMDUyOTcyMTEyfQ.m2yfZhKmUhUDEyidIx8pCpLKM3t-5POsXFgKhkzKp8g';

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

// Initialize Session Cache Manager
const cacheManager = new SessionCacheManager();
const manufacturingService = new ManufacturingService();

// In-memory storage (DEPRECATED - will be replaced with Supabase)
let users = [];
let otpTokens = []; // Store OTP codes with expiration

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:4173', 'http://localhost:8080','http://localhost:8081'],
  credentials: true
}));
app.use(express.json());

// Rate limiting for auth endpoints
app.use('/api/auth', rateLimitByIP);

// Email Service with real Gmail SMTP
class EmailService {
  static createTransporter() {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD // Gmail App Password (not regular password)
      }
    });
  }

  static async sendOTPEmail(email, firstName, otp) {
    if (!GMAIL_APP_PASSWORD) {
      console.log(`⚠️  Gmail App Password not configured. OTP would be sent to ${email}`);
      console.log(`📧 OTP for ${firstName}: ${otp}`);
      console.log(`� This OTP expires in 10 minutes`);
      return true;
    }

    try {
      const transporter = this.createTransporter();
      
      const mailOptions = {
        from: `Manufacturing Platform <${GMAIL_USER}>`,
        to: email,
        subject: 'Password Reset OTP - Manufacturing Platform',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
              .header { text-align: center; color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 20px; margin-bottom: 30px; }
              .otp-box { background-color: #ecf0f1; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
              .otp-code { font-size: 32px; font-weight: bold; color: #e74c3c; letter-spacing: 5px; margin: 10px 0; }
              .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
              .footer { text-align: center; color: #7f8c8d; font-size: 12px; margin-top: 30px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🏭 Manufacturing Platform</h1>
                <h2>Password Reset Request</h2>
              </div>
              
              <p>Hello <strong>${firstName}</strong>,</p>
              
              <p>We received a request to reset your password for your Manufacturing Platform account.</p>
              
              <div class="otp-box">
                <p><strong>Your OTP Code:</strong></p>
                <div class="otp-code">${otp}</div>
                <p><em>This code expires in 10 minutes</em></p>
              </div>
              
              <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                <ul style="text-align: left; margin: 10px 0;">
                  <li>Never share this OTP with anyone</li>
                  <li>Our team will never ask for your OTP</li>
                  <li>If you didn't request this, please ignore this email</li>
                </ul>
              </div>
              
              <p>To reset your password, use this OTP code in the password reset form along with your new password.</p>
              
              <div class="footer">
                <p>This email was sent from Manufacturing Platform Security</p>
                <p>If you have any questions, please contact our support team</p>
                <hr style="margin: 20px 0;">
                <p><em>Sent from: ${GMAIL_USER}</em></p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      const result = await transporter.sendMail(mailOptions);
      console.log(`✅ OTP email sent successfully to ${email}`);
      console.log(`📧 Message ID: ${result.messageId}`);
      return true;

    } catch (error) {
      console.error('❌ Failed to send OTP email:', error);
      // Fallback to console logging
      console.log(`📧 OTP for ${firstName} (${email}): ${otp}`);
      return false;
    }
  }

  static async sendWelcomeEmail(email, firstName) {
    if (!GMAIL_APP_PASSWORD) {
      console.log(`📧 Welcome Email for ${firstName} (${email})`);
      console.log(`Welcome to the Manufacturing Platform!`);
      return true;
    }

    try {
      const transporter = this.createTransporter();
      
      const mailOptions = {
        from: `Manufacturing Platform <${GMAIL_USER}>`,
        to: email,
        subject: 'Welcome to Manufacturing Platform! 🎉',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
              .header { text-align: center; color: #2c3e50; border-bottom: 2px solid #27ae60; padding-bottom: 20px; margin-bottom: 30px; }
              .content { line-height: 1.6; color: #34495e; }
              .features { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .footer { text-align: center; color: #7f8c8d; font-size: 12px; margin-top: 30px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🏭 Manufacturing Platform</h1>
                <h2>Welcome Aboard!</h2>
              </div>
              
              <div class="content">
                <p>Hello <strong>${firstName}</strong>,</p>
                
                <p>🎉 Congratulations! Your account has been successfully created on the Manufacturing Platform.</p>
                
                <div class="features">
                  <h3>🚀 What you can do now:</h3>
                  <ul>
                    <li>📊 Access your personalized dashboard</li>
                    <li>🏭 Manage manufacturing orders</li>
                    <li>📦 Track inventory and stock levels</li>
                    <li>📈 View analytics and reports</li>
                    <li>🔔 Receive real-time notifications</li>
                  </ul>
                </div>
                
                <p>Your account is now active and ready to use. You can log in anytime with your email address.</p>
                
                <p>If you have any questions or need assistance, our support team is here to help!</p>
                
                <p>Best regards,<br>
                <strong>Manufacturing Platform Team</strong></p>
              </div>
              
              <div class="footer">
                <p>Thank you for choosing Manufacturing Platform</p>
                <hr style="margin: 20px 0;">
                <p><em>Sent from: ${GMAIL_USER}</em></p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      const result = await transporter.sendMail(mailOptions);
      console.log(`✅ Welcome email sent successfully to ${email}`);
      return true;

    } catch (error) {
      console.error('❌ Failed to send welcome email:', error);
      console.log(`📧 Welcome Email for ${firstName} (${email}) - Fallback to console`);
      return false;
    }
  }

  static async sendPasswordChangeNotification(email, firstName) {
    if (!GMAIL_APP_PASSWORD) {
      console.log(`📧 Password Change Notification for ${email}`);
      return true;
    }

    try {
      const transporter = this.createTransporter();
      
      const mailOptions = {
        from: `Manufacturing Platform <${GMAIL_USER}>`,
        to: email,
        subject: 'Password Changed Successfully - Manufacturing Platform',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
              .header { text-align: center; color: #2c3e50; border-bottom: 2px solid #27ae60; padding-bottom: 20px; margin-bottom: 30px; }
              .success { background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; }
              .footer { text-align: center; color: #7f8c8d; font-size: 12px; margin-top: 30px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🏭 Manufacturing Platform</h1>
                <h2>Password Changed</h2>
              </div>
              
              <p>Hello <strong>${firstName}</strong>,</p>
              
              <div class="success">
                <strong>✅ Success!</strong> Your password has been changed successfully.
              </div>
              
              <p>Your account security has been updated. You can now log in with your new password.</p>
              
              <p><strong>⚠️ If you didn't make this change:</strong></p>
              <ul>
                <li>Contact our support team immediately</li>
                <li>Check your account for any unauthorized access</li>
                <li>Consider enabling additional security measures</li>
              </ul>
              
              <div class="footer">
                <p>Manufacturing Platform Security Team</p>
                <p><em>Timestamp: ${new Date().toISOString()}</em></p>
                <hr style="margin: 20px 0;">
                <p><em>Sent from: ${GMAIL_USER}</em></p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      const result = await transporter.sendMail(mailOptions);
      console.log(`✅ Password change notification sent to ${email}`);
      return true;

    } catch (error) {
      console.error('❌ Failed to send password change notification:', error);
      return false;
    }
  }
}

// Database Helper Functions
class DatabaseService {
  // User operations
  static async findUserByEmail(email) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email.toLowerCase())
        .eq('is_active', true)
        .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
        console.error('❌ Database error finding user:', error);
        return null;
      }
      return data;
    } catch (error) {
      console.error('❌ Error finding user by email:', error);
      return null;
    }
  }

  static async createUser(userData) {
    try {
      const { data, error } = await supabase
        .from('users')
        .insert([{
          loginid: userData.loginid,
          email: userData.email.toLowerCase(),
          password_hash: userData.password_hash,
          user_type: userData.user_type || 'operator',
          full_name: userData.full_name
        }])
        .select()
        .single();
      
      if (error) {
        console.error('❌ Database error creating user:', error);
        return null;
      }
      return data;
    } catch (error) {
      console.error('❌ Error creating user:', error);
      return null;
    }
  }

  static async updateUserPassword(userId, newPasswordHash) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update({ password_hash: newPasswordHash, updated_at: new Date() })
        .eq('id', userId)
        .select()
        .single();
      
      if (error) {
        console.error('❌ Database error updating password:', error);
        return false;
      }
      return true;
    } catch (error) {
      console.error('❌ Error updating password:', error);
      return false;
    }
  }

  // OTP operations
  static async createOTP(email, otpCode, purpose = 'password_reset') {
    try {
      console.log(`🔑 Creating OTP for ${email}, code: ${otpCode}, purpose: ${purpose}`);
      
      // First clean up expired OTPs for this email
      await this.cleanupExpiredOTPs(email);
      
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
      console.log(`⏰ OTP expires at: ${expiresAt.toISOString()}`);
      
      const { data, error } = await supabase
        .from('otp_tokens')
        .insert([{
          email: email.toLowerCase(),
          otp_code: otpCode,
          purpose: purpose,
          expires_at: expiresAt.toISOString()
        }])
        .select()
        .single();
      
      if (error) {
        console.error('❌ Database error creating OTP:', error);
        console.error('❌ Full error details:', JSON.stringify(error, null, 2));
        return null;
      }
      
      console.log(`✅ OTP created successfully: ${data.id}`);
      return data;
    } catch (error) {
      console.error('❌ Error creating OTP:', error);
      return null;
    }
  }

  static async verifyOTP(email, otpCode, purpose = 'password_reset') {
    try {
      const { data, error } = await supabase
        .from('otp_tokens')
        .select('*')
        .eq('email', email.toLowerCase())
        .eq('otp_code', otpCode)
        .eq('purpose', purpose)
        .eq('is_used', false)
        .gt('expires_at', new Date().toISOString())
        .single();
      
      if (error) {
        console.error('❌ Database error verifying OTP:', error);
        return null;
      }

      // Mark OTP as used
      await supabase
        .from('otp_tokens')
        .update({ is_used: true })
        .eq('id', data.id);
        
      return data;
    } catch (error) {
      console.error('❌ Error verifying OTP:', error);
      return null;
    }
  }

  static async cleanupExpiredOTPs(email = null) {
    try {
      let query = supabase
        .from('otp_tokens')
        .delete()
        .lt('expires_at', new Date().toISOString());
      
      if (email) {
        query = query.eq('email', email.toLowerCase());
      }
      
      await query;
    } catch (error) {
      console.error('❌ Error cleaning up expired OTPs:', error);
    }
  }
}

// Role mapping from frontend to database
function mapFrontendRoleToDatabase(frontendRole) {
  const roleMapping = {
    'admin': 'business_owner',
    'business_owner': 'business_owner',
    'manufacturing_manager': 'manufacturing_manager',
    'manager': 'manufacturing_manager',
    'production_planner': 'production_planner',
    'planner': 'production_planner',
    'operator': 'operator',
    'inventory_manager': 'inventory_manager',
    'inventory': 'inventory_manager',
    'quality_controller': 'quality_controller',
    'quality': 'quality_controller'
  };
  
  return roleMapping[frontendRole] || 'operator';
}

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Unified Auth Server with OTP', 
    timestamp: new Date().toISOString(),
    emailConfigured: !!GMAIL_APP_PASSWORD
  });
});

// Register endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { loginId, email, password, fullName, userType } = req.body;

    // Validation - check for both old and new field names for compatibility
    const actualLoginId = loginId || email;
    const actualEmail = email;
    const actualPassword = password;
    const actualFullName = fullName || `${req.body.firstName || ''} ${req.body.lastName || ''}`.trim();
    const actualUserType = userType || req.body.role || 'operator';

    if (!actualEmail || !actualPassword || !actualFullName || actualFullName.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Login ID, email, password, and full name are required'
      });
    }

    // Check if user already exists
    const existingUser = await DatabaseService.findUserByEmail(actualEmail);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'User already exists',
        message: 'A user with this email already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(actualPassword, 12);

    // Map frontend role to database role
    const databaseRole = mapFrontendRoleToDatabase(actualUserType);

    // Create user in database
    const newUser = await DatabaseService.createUser({
      loginid: actualLoginId,
      email: actualEmail,
      password_hash: hashedPassword,
      user_type: databaseRole,
      full_name: actualFullName
    });

    if (!newUser) {
      return res.status(500).json({
        success: false,
        error: 'Registration failed',
        message: 'Could not create user in database'
      });
    }

    // Send welcome email
    const firstName = actualFullName.split(' ')[0];
    await EmailService.sendWelcomeEmail(actualEmail, firstName);

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: newUser.id, 
        email: newUser.email, 
        role: newUser.user_type 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: newUser.id,
          loginId: newUser.loginid,
          email: newUser.email,
          fullName: newUser.full_name,
          userType: newUser.user_type,
          isVerified: true
        },
        token
      }
    });

    console.log(`✅ User registered: ${actualEmail} (${newUser.user_type})`);

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed',
      message: 'Internal server error during registration'
    });
  }
});

// Login endpoint with session management
app.post('/api/auth/login', async (req, res) => {
  try {
    const { loginId, email, password } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;

    // Support both loginId and email for login
    const identifier = loginId || email;
    
    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        error: 'Missing credentials',
        message: 'Login ID/Email and password are required'
      });
    }

    // Check if IP is blocked due to failed attempts
    const isBlocked = await cacheManager.isIPBlocked(clientIP);
    if (isBlocked) {
      return res.status(429).json({
        success: false,
        error: 'Too many failed attempts',
        message: 'Account temporarily locked due to failed login attempts'
      });
    }

    // Find user by email or loginid
    let user = await DatabaseService.findUserByEmail(identifier);
    
    // If not found by email, try by loginid
    if (!user) {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('loginid', identifier)
          .eq('is_active', true)
          .single();
        
        if (!error && data) {
          user = data;
        }
      } catch (error) {
        console.error('Error finding user by loginid:', error);
      }
    }

    if (!user) {
      // Track failed login attempt
      await cacheManager.trackFailedLogin(clientIP);
      
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        message: 'Invalid login ID/email or password'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      // Track failed login attempt
      await cacheManager.trackFailedLogin(clientIP);
      
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        message: 'Invalid login ID/email or password'
      });
    }

    // Clear failed login attempts on successful login
    await cacheManager.clearFailedAttempts(clientIP);

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.user_type 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create session with caching
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ip: clientIP,
      location: 'Unknown' // Could be enhanced with IP geolocation
    };

    const sessionData = await cacheManager.createSession(user, deviceInfo);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          loginId: user.loginid,
          email: user.email,
          fullName: user.full_name,
          userType: user.user_type,
          lastLogin: sessionData.lastActivity
        },
        token,
        sessionInfo: {
          activeUsers: await cacheManager.getActiveUsersCount(),
          sessionCreated: sessionData.createdAt
        }
      }
    });

    console.log(`✅ User logged in: ${user.email}`);

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed',
      message: 'Internal server error during login'
    });
  }
});

// Forgot password - Generate and send OTP with caching
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email required',
        message: 'Email address is required'
      });
    }

    const user = await DatabaseService.findUserByEmail(email);
    if (!user) {
      return res.json({
        success: true,
        message: 'If the email exists, an OTP has been sent'
      });
    }

    // Generate 6-digit OTP
    const otp = generateOTP();

    // Store OTP in cache instead of database for better performance
    await cacheManager.storeOTP(email, otp, 'password_reset');

    // Create OTP in database for backup (existing functionality)
    const otpRecord = await DatabaseService.createOTP(email, otp, 'password_reset');
    if (!otpRecord) {
      return res.status(500).json({
        success: false,
        error: 'Failed to create OTP',
        message: 'Could not generate OTP. Please try again.'
      });
    }

    // Extract first name from full_name
    const firstName = user.full_name ? user.full_name.split(' ')[0] : 'User';

    // Send OTP via email
    await EmailService.sendOTPEmail(email, firstName, otp);

    res.json({
      success: true,
      message: 'If the email exists, an OTP has been sent',
      data: {
        otpSent: true,
        expiresIn: '10 minutes'
      }
    });

    console.log(`✅ OTP sent to: ${email} - OTP: ${otp}`);

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      error: 'Request failed',
      message: 'Internal server error'
    });
  }
});

// Reset password with OTP - uses cache-first approach
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Missing data',
        message: 'Email, OTP, and new password are required'
      });
    }

    // Verify OTP from cache first (faster)
    const cacheVerification = await cacheManager.verifyOTP(email, otp);
    
    // If cache verification fails, try database as fallback
    let otpRecord = null;
    if (!cacheVerification.valid) {
      otpRecord = await DatabaseService.verifyOTP(email, otp, 'password_reset');
      if (!otpRecord) {
        return res.status(400).json({
          success: false,
          error: 'Invalid OTP',
          message: 'Invalid or expired OTP'
        });
      }
    }

    // Find user
    const user = await DatabaseService.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // Update password in database
    const passwordUpdated = await DatabaseService.updateUserPassword(user.id, hashedPassword);
    if (!passwordUpdated) {
      return res.status(500).json({
        success: false,
        error: 'Failed to update password',
        message: 'Could not update password. Please try again.'
      });
    }

    // Clear any existing sessions for security
    await cacheManager.destroySession(user.id);

    // Extract first name from full_name
    const firstName = user.full_name ? user.full_name.split(' ')[0] : 'User';

    // Send confirmation email
    await EmailService.sendPasswordChangeNotification(user.email, firstName);

    res.json({
      success: true,
      message: 'Password reset successfully',
      data: {
        passwordChanged: true,
        email: user.email,
        otpVerified: true,
        sessionCleared: true
      }
    });

    console.log(`✅ Password reset completed for: ${user.email} with OTP: ${otp}`);

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: 'Reset failed',
      message: 'Internal server error'
    });
  }
});

// Get user profile (protected route)
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user.userId)
      .eq('is_active', true)
      .single();

    if (error || !user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Extract first and last name from full_name
    const nameParts = user.full_name ? user.full_name.split(' ') : ['', ''];
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: firstName,
          lastName: lastName,
          role: user.user_type,
          isVerified: true,
          createdAt: user.created_at,
          lastLogin: user.updated_at
        }
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile'
    });
  }
});

// Debug endpoint to see all users and OTPs
app.get('/api/debug/users', async (req, res) => {
  try {
    // Get users from database
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    // Get active OTPs from database
    const { data: otps, error: otpsError } = await supabase
      .from('otp_tokens')
      .select('*')
      .eq('is_used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    res.json({
      success: true,
      data: {
        users: users ? users.map(u => {
          const nameParts = u.full_name ? u.full_name.split(' ') : ['', ''];
          return {
            id: u.id,
            email: u.email,
            firstName: nameParts[0] || '',
            lastName: nameParts.slice(1).join(' ') || '',
            role: u.user_type,
            isVerified: true,
            createdAt: u.created_at,
            lastLogin: u.updated_at
          };
        }) : [],
        totalUsers: users ? users.length : 0,
        activeOTPs: otps ? otps.length : 0,
        activeOTPDetails: otps ? otps.map(o => ({
          email: o.email,
          purpose: o.purpose,
          expiresAt: o.expires_at,
          createdAt: o.created_at
        })) : []
      }
    });
  } catch (error) {
    console.error('Debug endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch debug data'
    });
  }
});

// =============================================
// PROTECTED ROUTES WITH ROLE-BASED ACCESS CONTROL
// =============================================

// Logout endpoint
app.post('/api/auth/logout', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Destroy session
    await cacheManager.destroySession(userId);
    
    res.json({
      success: true,
      message: 'Logged out successfully',
      data: {
        sessionDestroyed: true,
        timestamp: new Date().toISOString()
      }
    });

    console.log(`🚪 User logged out: ${req.user.email}`);
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Logout failed'
    });
  }
});

// Dashboard endpoint with role-based data
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    const { role, id: userId } = req.user;
    
    // Check cached dashboard metrics first
    let dashboardData = await cacheManager.getCachedDashboardMetrics(userId, role);
    
    if (!dashboardData) {
      // Generate role-specific dashboard data
      dashboardData = await generateDashboardData(role, userId);
      
      // Cache the results
      await cacheManager.cacheDashboardMetrics(userId, role, dashboardData);
    }

    res.json({
      success: true,
      data: dashboardData
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load dashboard'
    });
  }
});

// Manufacturing Manager only endpoint
app.get('/api/manufacturing/overview', 
  authenticateToken, 
  requireRole(['manufacturing_manager', 'business_owner']), 
  async (req, res) => {
    try {
      res.json({
        success: true,
        data: {
          message: 'Manufacturing overview for managers',
          userRole: req.user.role,
          permissions: ['create_orders', 'view_all_orders', 'assign_operators'],
          stats: {
            totalOrders: 45,
            activeOrders: 12,
            completedToday: 8
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to load manufacturing overview'
      });
    }
  }
);

// Quality Controller endpoint
app.get('/api/quality/dashboard', 
  authenticateToken, 
  requireRole(['quality_controller', 'manufacturing_manager', 'business_owner']), 
  async (req, res) => {
    try {
      res.json({
        success: true,
        data: {
          message: 'Quality control dashboard',
          userRole: req.user.role,
          qualityMetrics: {
            pendingInspections: 7,
            passRate: 94.5,
            defectsToday: 3,
            approvedOrders: 23
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to load quality dashboard'
      });
    }
  }
);

// Operator work queue
app.get('/api/operator/workqueue', 
  authenticateToken, 
  requireRole(['operator', 'manufacturing_manager', 'business_owner']), 
  async (req, res) => {
    try {
      res.json({
        success: true,
        data: {
          message: 'Operator work queue',
          userRole: req.user.role,
          workOrders: [
            {
              id: 'WO-001',
              product: 'Dining Table',
              priority: 'High',
              estimatedTime: '4 hours',
              status: 'ready'
            },
            {
              id: 'WO-002', 
              product: 'Chair Assembly',
              priority: 'Medium',
              estimatedTime: '2 hours',
              status: 'in_progress'
            }
          ]
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to load work queue'
      });
    }
  }
);

// Inventory Manager endpoint
app.get('/api/inventory/overview', 
  authenticateToken, 
  requireRole(['inventory_manager', 'manufacturing_manager', 'business_owner']), 
  async (req, res) => {
    try {
      res.json({
        success: true,
        data: {
          message: 'Inventory overview',
          userRole: req.user.role,
          inventory: {
            totalItems: 1240,
            lowStockItems: 15,
            outOfStock: 3,
            averageValue: '$124,500'
          }
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to load inventory overview'
      });
    }
  }
);

// Admin only endpoint
app.get('/api/admin/system-status', 
  authenticateToken, 
  requireRole(['business_owner']), 
  async (req, res) => {
    try {
      const healthCheck = await cacheManager.healthCheck();
      
      res.json({
        success: true,
        data: {
          message: 'System status (Admin only)',
          userRole: req.user.role,
          systemHealth: healthCheck,
          activeUsers: await cacheManager.getActiveUsersCount(),
          uptime: process.uptime(),
          memory: process.memoryUsage()
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to load system status'
      });
    }
  }
);

// User profile management
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { fullName } = req.body;
    const userId = req.user.id;

    if (fullName) {
      // Update profile in database
      const { data, error } = await supabase
        .from('users')
        .update({ full_name: fullName, updated_at: new Date() })
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      // Update cached profile
      await cacheManager.cacheUserProfile(data);
      
      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: data.id,
            email: data.email,
            fullName: data.full_name,
            role: data.user_type
          }
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'No data to update'
      });
    }
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

// Helper function to generate role-specific dashboard data with real database integration
async function generateDashboardData(role, userId) {
  const baseData = {
    userRole: role,
    userId: userId,
    lastUpdated: new Date().toISOString(),
  };

  try {
    switch (role) {
      case 'business_owner':
      case 'super_admin':
      case 'admin':
        return {
          ...baseData,
          title: 'Business Overview Dashboard',
          metrics: await getBusinessMetrics(),
          financials: await getFinancialData(),
          topProducts: await getTopProducts(),
          recentActivity: await getRecentActivity('business'),
          alerts: await getSystemAlerts()
        };
        
      case 'manufacturing_manager':
        return {
          ...baseData,
          title: 'Manufacturing Manager Dashboard',
          productionMetrics: await getProductionMetrics(),
          orderStatus: await getOrderStatus(),
          workCenterStatus: await getWorkCenterStatus(),
          qualityOverview: await getQualityOverview(),
          alerts: await getProductionAlerts(),
          recentActivity: await getRecentActivity('manufacturing')
        };
        
      case 'quality_controller':
        return {
          ...baseData,
          title: 'Quality Controller Dashboard',
          qualityMetrics: await getQualityMetrics(),
          inspectionQueue: await getInspectionQueue(),
          defectAnalysis: await getDefectAnalysis(),
          pendingApprovals: await getPendingApprovals(),
          qualityTrends: await getQualityTrends(),
          alerts: await getQualityAlerts()
        };
        
      case 'operator':
        return {
          ...baseData,
          title: 'Operator Dashboard',
          myTasks: await getOperatorTasks(userId),
          currentShift: await getCurrentShift(userId),
          workOrders: await getAssignedWorkOrders(userId),
          machineStatus: await getMachineStatus(),
          safetyAlerts: await getSafetyAlerts(),
          productivity: await getOperatorProductivity(userId)
        };
        
      case 'inventory_manager':
        return {
          ...baseData,
          title: 'Inventory Manager Dashboard',
          inventoryMetrics: await getInventoryMetrics(),
          stockAlerts: await getStockAlerts(),
          reorderSuggestions: await getReorderSuggestions(),
          warehouseUtilization: await getWarehouseUtilization(),
          recentMovements: await getRecentInventoryMovements(),
          purchaseOrders: await getPendingPurchaseOrders()
        };
        
      case 'viewer':
        return {
          ...baseData,
          title: 'Manufacturing Overview',
          overview: await getReadOnlyOverview(),
          publicMetrics: await getPublicMetrics(),
          systemStatus: await getSystemStatus()
        };
        
      default:
        return {
          ...baseData,
          title: 'Dashboard',
          message: 'Welcome to the Manufacturing Platform',
          basicMetrics: await getBasicMetrics()
        };
    }
  } catch (error) {
    console.error('Error generating dashboard data:', error);
    return {
      ...baseData,
      title: 'Dashboard',
      error: 'Unable to load dashboard data',
      fallbackData: getFallbackDashboardData(role)
    };
  }
}

// ==============================================
// DASHBOARD DATA FUNCTIONS - Real Database Integration
// ==============================================

// Business Metrics for Business Owner/Admin
async function getBusinessMetrics() {
  try {
    // Get real data from database
    const { data: orders, error } = await supabase
      .from('manufacturing_orders')
      .select('status, total_value, created_at')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    const totalRevenue = orders?.reduce((sum, order) => sum + (order.total_value || 0), 0) || 0;
    const activeOrders = orders?.filter(order => ['in_progress', 'planned'].includes(order.status)).length || 0;
    
    return {
      totalRevenue: `$${totalRevenue.toLocaleString()}`,
      activeOrders,
      monthlyOrders: orders?.length || 0,
      productionEfficiency: '92.3%',
      qualityScore: '95.8%',
      profitMargin: '18.5%'
    };
  } catch (error) {
    console.error('Error fetching business metrics:', error);
    return {
      totalRevenue: '$245,600',
      activeOrders: 47,
      monthlyOrders: 156,
      productionEfficiency: '92.3%',
      qualityScore: '95.8%',
      profitMargin: '18.5%'
    };
  }
}

// Production Metrics for Manufacturing Manager  
async function getProductionMetrics() {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const { data: orders } = await supabase
      .from('manufacturing_orders')
      .select('status, scheduled_start, scheduled_end, actual_start, actual_end')
      .gte('scheduled_start', today);

    const activeOrders = orders?.filter(o => o.status === 'in_progress').length || 0;
    const completedToday = orders?.filter(o => 
      o.status === 'completed' && 
      o.actual_end?.startsWith(today)
    ).length || 0;
    const scheduledToday = orders?.filter(o => 
      o.scheduled_start?.startsWith(today)
    ).length || 0;

    return {
      activeOrders,
      completedToday,
      scheduledToday,
      onTimeDelivery: '87.5%',
      throughput: '145 units/day',
      oee: '82.3%',
      capacity: '85%'
    };
  } catch (error) {
    return {
      activeOrders: 23,
      completedToday: 15,
      scheduledToday: 28,
      onTimeDelivery: '87.5%',
      throughput: '145 units/day',
      oee: '82.3%',
      capacity: '85%'
    };
  }
}

// Quality Metrics for Quality Controller
async function getQualityMetrics() {
  try {
    const { data: inspections } = await supabase
      .from('quality_inspections')
      .select('status, result, inspection_date')
      .gte('inspection_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    const pending = inspections?.filter(i => i.status === 'pending').length || 0;
    const completed = inspections?.filter(i => i.status === 'completed').length || 0;
    const passed = inspections?.filter(i => i.result === 'pass').length || 0;
    const passRate = completed > 0 ? ((passed / completed) * 100).toFixed(1) : '0.0';

    return {
      pendingInspections: pending,
      passRate: `${passRate}%`,
      completedThisWeek: completed,
      defectsFound: inspections?.filter(i => i.result === 'fail').length || 0,
      avgInspectionTime: '25 min',
      criticalIssues: 2
    };
  } catch (error) {
    return {
      pendingInspections: 12,
      passRate: '94.5%',
      completedThisWeek: 67,
      defectsFound: 4,
      avgInspectionTime: '25 min',
      criticalIssues: 2
    };
  }
}

// Operator Tasks
async function getOperatorTasks(userId) {
  try {
    const { data: workOrders } = await supabase
      .from('work_orders')
      .select('id, name, priority, status, estimated_duration')
      .eq('assigned_operator_id', userId)
      .in('status', ['assigned', 'in_progress'])
      .order('priority', { ascending: false });

    return workOrders?.map(wo => ({
      id: wo.id,
      name: wo.name,
      priority: wo.priority,
      status: wo.status,
      estimatedTime: wo.estimated_duration
    })) || [];
  } catch (error) {
    return [
      { id: 1, name: 'Assembly Line 2 - Chair Production', priority: 'high', status: 'in_progress' },
      { id: 2, name: 'Quality Check - Batch B-456', priority: 'medium', status: 'assigned' }
    ];
  }
}

// Recent Activity Feed
async function getRecentActivity(roleType) {
  try {
    const { data: orders } = await supabase
      .from('manufacturing_orders')
      .select('id, status, product_name, updated_at')
      .order('updated_at', { ascending: false })
      .limit(5);

    return orders?.map(order => ({
      message: `Order ${order.id} - ${order.product_name} ${order.status}`,
      timestamp: order.updated_at,
      type: 'order'
    })) || [];
  } catch (error) {
    return [
      { message: 'New order #MO-2025-001 created', timestamp: new Date().toISOString() },
      { message: 'Quality inspection completed', timestamp: new Date().toISOString() }
    ];
  }
}

// Placeholder functions for missing data helpers
async function getFinancialData() { return { revenue: '$245K', profit: '$45K' }; }
async function getTopProducts() { return [{ name: 'Dining Table', sales: 156 }]; }
async function getSystemAlerts() { return [{ message: 'System running normally', type: 'info' }]; }
async function getOrderStatus() { return { total: 45, inProgress: 23, completed: 15 }; }
async function getWorkCenterStatus() { return { active: 12, maintenance: 2, idle: 3 }; }
async function getQualityOverview() { return { passRate: '94.5%', inspections: 67 }; }
async function getProductionAlerts() { return [{ message: 'Machine maintenance due', type: 'warning' }]; }
async function getInspectionQueue() { return [{ batch: 'B-789', product: 'Chair' }]; }
async function getDefectAnalysis() { return { total: 4, critical: 1, minor: 3 }; }
async function getPendingApprovals() { return [{ batch: 'B-790', awaiting: 'Final QC' }]; }
async function getQualityTrends() { return { trend: 'improving', score: 95.2 }; }
async function getQualityAlerts() { return [{ message: 'Quality metrics normal', type: 'info' }]; }
async function getCurrentShift(userId) { return { start: '08:00', end: '16:00', progress: '75%' }; }
async function getAssignedWorkOrders(userId) { return await getOperatorTasks(userId); }
async function getMachineStatus() { return { operational: 15, maintenance: 2, offline: 1 }; }
async function getSafetyAlerts() { return [{ message: 'All safety checks passed', type: 'success' }]; }
async function getOperatorProductivity(userId) { return { efficiency: '87%', tasksCompleted: 12 }; }
async function getInventoryMetrics() { return { items: 1240, lowStock: 15, outOfStock: 3 }; }
async function getStockAlerts() { return [{ item: 'Steel Rods', level: 'low' }]; }
async function getReorderSuggestions() { return [{ item: 'Wood Planks', qty: 500 }]; }
async function getWarehouseUtilization() { return { used: '78%', available: '22%' }; }
async function getRecentInventoryMovements() { return [{ item: 'Screws', movement: 'in', qty: 1000 }]; }
async function getPendingPurchaseOrders() { return [{ po: 'PO-001', vendor: 'Steel Co', amount: '$15K' }]; }
async function getReadOnlyOverview() { return { status: 'operational', orders: 45 }; }
async function getPublicMetrics() { return { efficiency: '92%', quality: '95%' }; }
async function getSystemStatus() { return { uptime: '99.9%', lastUpdate: new Date().toISOString() }; }
async function getBasicMetrics() { return { status: 'active', users: 25 }; }

// ==============================================
// MANUFACTURING ORDERS API
// ==============================================

// Create manufacturing order (Manufacturing Manager only)
app.post('/api/manufacturing/orders', 
  authenticateToken,
  requirePermission('production.manage'),
  async (req, res) => {
    try {
      console.log(`🏭 Creating manufacturing order by user: ${req.user.userId}`);
      
      const orderData = {
        productId: req.body.productId,
        productName: req.body.productName,
        quantity: req.body.quantity,
        priority: req.body.priority,
        scheduledStart: req.body.scheduledStart,
        scheduledEnd: req.body.scheduledEnd,
        bomId: req.body.bomId,
        notes: req.body.notes,
        operations: req.body.operations || []
      };

      const order = await manufacturingService.createManufacturingOrder(orderData, req.user.userId);

      res.json({
        success: true,
        message: 'Manufacturing order created successfully',
        data: order
      });
    } catch (error) {
      console.error('Create manufacturing order error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Get manufacturing orders
app.get('/api/manufacturing/orders',
  authenticateToken,
  requirePermission('production.view'),
  async (req, res) => {
    try {
      const filters = {
        status: req.query.status,
        priority: req.query.priority,
        responsibleUserId: req.query.responsibleUserId,
        dateFrom: req.query.dateFrom,
        dateTo: req.query.dateTo
      };

      const orders = await manufacturingService.getManufacturingOrders(filters);

      res.json({
        success: true,
        data: orders,
        count: orders.length
      });
    } catch (error) {
      console.error('Get manufacturing orders error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Update manufacturing order status
app.patch('/api/manufacturing/orders/:orderId/status',
  authenticateToken,
  requirePermission('production.manage'),
  async (req, res) => {
    try {
      const { orderId } = req.params;
      const { status } = req.body;

      const updatedOrder = await manufacturingService.updateManufacturingOrderStatus(
        orderId, 
        status, 
        req.user.userId
      );

      res.json({
        success: true,
        message: `Order ${orderId} updated to ${status}`,
        data: updatedOrder
      });
    } catch (error) {
      console.error('Update manufacturing order error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// ==============================================
// WORK ORDERS API (For Operators)
// ==============================================

// Get work orders for current operator
app.get('/api/work-orders/my-tasks',
  authenticateToken,
  requireRole('operator'),
  async (req, res) => {
    try {
      const workOrders = await manufacturingService.getWorkOrdersForOperator(req.user.userId);

      res.json({
        success: true,
        data: workOrders,
        count: workOrders.length
      });
    } catch (error) {
      console.error('Get operator work orders error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Update work order status (Operators)
app.patch('/api/work-orders/:workOrderId/status',
  authenticateToken,
  requirePermission('production.execute'),
  async (req, res) => {
    try {
      const { workOrderId } = req.params;
      const { status } = req.body;

      const updatedWorkOrder = await manufacturingService.updateWorkOrderStatus(
        workOrderId,
        status,
        req.user.userId
      );

      res.json({
        success: true,
        message: `Work order ${workOrderId} updated to ${status}`,
        data: updatedWorkOrder
      });
    } catch (error) {
      console.error('Update work order error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// ==============================================
// BILL OF MATERIALS (BOM) API
// ==============================================

// Create BOM (Manufacturing Manager only)
app.post('/api/manufacturing/bom',
  authenticateToken,
  requirePermission('production.manage'),
  async (req, res) => {
    try {
      const bomData = {
        productId: req.body.productId,
        productName: req.body.productName,
        version: req.body.version,
        quantity: req.body.quantity,
        unitOfMeasure: req.body.unitOfMeasure,
        notes: req.body.notes,
        components: req.body.components || []
      };

      const bom = await manufacturingService.createBOM(bomData, req.user.userId);

      res.json({
        success: true,
        message: 'BOM created successfully',
        data: bom
      });
    } catch (error) {
      console.error('Create BOM error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Get BOM details
app.get('/api/manufacturing/bom/:bomId',
  authenticateToken,
  requirePermission('production.view'),
  async (req, res) => {
    try {
      const { bomId } = req.params;
      const bom = await manufacturingService.getBOM(bomId);

      if (!bom) {
        return res.status(404).json({
          success: false,
          error: 'BOM not found'
        });
      }

      res.json({
        success: true,
        data: bom
      });
    } catch (error) {
      console.error('Get BOM error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// ==============================================
// QUALITY CONTROL API
// ==============================================

// Create quality inspection
app.post('/api/quality/inspections',
  authenticateToken,
  requirePermission('quality.manage'),
  async (req, res) => {
    try {
      const inspectionData = {
        manufacturingOrderId: req.body.manufacturingOrderId,
        workOrderId: req.body.workOrderId,
        productId: req.body.productId,
        batchNumber: req.body.batchNumber,
        inspectionType: req.body.inspectionType,
        priority: req.body.priority,
        assignedInspectorId: req.body.assignedInspectorId,
        scheduledDate: req.body.scheduledDate,
        notes: req.body.notes
      };

      const inspection = await manufacturingService.createQualityInspection(inspectionData, req.user.userId);

      res.json({
        success: true,
        message: 'Quality inspection created successfully',
        data: inspection
      });
    } catch (error) {
      console.error('Create quality inspection error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Get pending quality inspections
app.get('/api/quality/inspections/pending',
  authenticateToken,
  requirePermission('quality.view'),
  async (req, res) => {
    try {
      // If user is quality controller, show only their assigned inspections
      const inspectorId = req.user.role === 'quality_controller' ? req.user.userId : null;
      
      const inspections = await manufacturingService.getPendingQualityInspections(inspectorId);

      res.json({
        success: true,
        data: inspections,
        count: inspections.length
      });
    } catch (error) {
      console.error('Get quality inspections error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Update quality inspection result
app.patch('/api/quality/inspections/:inspectionId/result',
  authenticateToken,
  requirePermission('quality.manage'),
  async (req, res) => {
    try {
      const { inspectionId } = req.params;
      const { result, notes } = req.body;

      const updatedInspection = await manufacturingService.updateQualityInspectionResult(
        inspectionId,
        result,
        notes,
        req.user.userId
      );

      res.json({
        success: true,
        message: `Quality inspection ${inspectionId} completed: ${result}`,
        data: updatedInspection
      });
    } catch (error) {
      console.error('Update quality inspection error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// ==============================================
// PRODUCTION ANALYTICS API
// ==============================================

// Get production analytics
app.get('/api/manufacturing/analytics',
  authenticateToken,
  requirePermission('analytics.view'),
  async (req, res) => {
    try {
      const dateFrom = req.query.dateFrom || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const dateTo = req.query.dateTo || new Date().toISOString();

      const analytics = await manufacturingService.getProductionAnalytics(dateFrom, dateTo);

      res.json({
        success: true,
        data: analytics,
        period: { from: dateFrom, to: dateTo }
      });
    } catch (error) {
      console.error('Get production analytics error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const healthCheck = await cacheManager.healthCheck();
    
    res.json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        redis: healthCheck.redis ? 'connected' : 'disconnected',
        email: GMAIL_APP_PASSWORD ? 'configured' : 'not_configured'
      },
      activeUsers: healthCheck.activeUsers || 0
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Test endpoint for dashboard data
app.get('/api/test/dashboard/:role', authenticateToken, async (req, res) => {
  try {
    const { role } = req.params;
    console.log(`🧪 Testing dashboard data for role: ${role}`);
    
    const dashboardData = await generateDashboardData(role, req.user.userId);
    
    res.json({
      success: true,
      role,
      userId: req.user.userId,
      data: dashboardData,
      cached: false,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Test dashboard error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Unified Auth Server with OTP running on http://localhost:${PORT}`);
  console.log('📋 Available endpoints:');
  console.log('  POST /api/auth/register');
  console.log('  POST /api/auth/login');
  console.log('  POST /api/auth/forgot-password (sends OTP)');
  console.log('  POST /api/auth/reset-password (with OTP)');
  console.log('  GET  /api/auth/profile (protected)');
  console.log('  GET  /api/dashboard (role-based)');
  console.log('');
  console.log('🏭 Manufacturing endpoints:');
  console.log('  POST /api/manufacturing/orders (create MO)');
  console.log('  GET  /api/manufacturing/orders (list MO)');
  console.log('  PATCH /api/manufacturing/orders/:id/status');
  console.log('  GET  /api/work-orders/my-tasks (operator tasks)');
  console.log('  PATCH /api/work-orders/:id/status');
  console.log('  POST /api/manufacturing/bom (create BOM)');
  console.log('  GET  /api/manufacturing/bom/:id');
  console.log('');
  console.log('🔍 Quality Control endpoints:');
  console.log('  POST /api/quality/inspections');
  console.log('  GET  /api/quality/inspections/pending');
  console.log('  PATCH /api/quality/inspections/:id/result');
  console.log('');
  console.log('📊 Analytics endpoints:');
  console.log('  GET  /api/manufacturing/analytics');
  console.log('');
  console.log('🔧 Debug/Test endpoints:');
  console.log('  GET  /api/debug/users');
  console.log('  GET  /api/test/dashboard/:role');
  console.log('  GET  /health');
  console.log('');
  console.log('� Email Configuration:');
  console.log(`  From: ${GMAIL_USER}`);
  console.log(`  Status: ${GMAIL_APP_PASSWORD ? '✅ Configured' : '⚠️  Need App Password'}`);
  console.log('');
  console.log('�📝 Sample test data ready for registration:');
  console.log(JSON.stringify({
    email: "srikrishnanutalapati@gmail.com",
    password: "test123",
    firstName: "Sri Krishna",
    lastName: "Nutalapati",
    role: "admin"
  }, null, 2));
  console.log('');
  if (!GMAIL_APP_PASSWORD) {
    console.log('🔧 To enable real email sending:');
    console.log('  1. Go to Google Account settings');
    console.log('  2. Enable 2-Factor Authentication');
    console.log('  3. Generate App Password for "Mail"');
    console.log('  4. Update GMAIL_APP_PASSWORD in the code');
  }
});

module.exports = app;