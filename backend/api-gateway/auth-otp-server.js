const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3010;

// Configuration
const JWT_SECRET = 'test-jwt-secret-key-for-authentication';
const GMAIL_USER = 'nutalapatisrikrishna85@gmail.com';
const GMAIL_APP_PASSWORD = ''; // You'll need to generate this

// In-memory storage
let users = [];
let otpTokens = []; // Store OTP codes with expiration

// Middleware
app.use(cors());
app.use(express.json());

// Email Service with real Gmail SMTP
class EmailService {
  static createTransporter() {
    return nodemailer.createTransporter({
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
      console.log(`🔗 This OTP expires in 10 minutes`);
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
              
              <p>To reset your password:</p>
              <ol style="text-align: left;">
                <li>Enter the OTP code above in the verification form</li>
                <li>Create a new secure password</li>
                <li>Confirm your new password</li>
              </ol>
              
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

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Auth Server with OTP', 
    timestamp: new Date().toISOString(),
    emailConfigured: !!GMAIL_APP_PASSWORD
  });
});

// Register endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, loginId, role = 'operator' } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Email, password, firstName, and lastName are required'
      });
    }

    // Generate loginId if not provided (from firstName + random number)
    const userLoginId = loginId || `${firstName.toLowerCase()}${Math.floor(Math.random() * 1000)}`;

    const existingUser = users.find(u => 
      u.email.toLowerCase() === email.toLowerCase() ||
      (u.loginId && u.loginId.toLowerCase() === userLoginId.toLowerCase())
    );
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'User already exists',
        message: 'A user with this email or login ID already exists'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = {
      id: crypto.randomUUID(),
      email: email.toLowerCase(),
      loginId: userLoginId,
      password: hashedPassword,
      firstName,
      lastName,
      role,
      isVerified: true,
      createdAt: new Date()
    };

    users.push(newUser);

    // Send welcome email
    await EmailService.sendWelcomeEmail(email, firstName);

    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          loginId: newUser.loginId,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          role: newUser.role,
          isVerified: newUser.isVerified
        },
        token
      }
    });

    console.log(`✅ User registered: ${email} (${role})`);

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed',
      message: 'Internal server error during registration'
    });
  }
});

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, loginId, password } = req.body;
    const credential = email || loginId; // Accept either email or loginId

    if (!credential || !password) {
      return res.status(400).json({
        success: false,
        error: 'Missing credentials',
        message: 'Email/Login ID and password are required'
      });
    }

    // Find user by email or loginId
    const user = users.find(u => 
      u.email.toLowerCase() === credential.toLowerCase() || 
      (u.loginId && u.loginId.toLowerCase() === credential.toLowerCase())
    );
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        message: 'Invalid email/login ID or password'
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        message: 'Invalid email or password'
      });
    }

    user.lastLogin = new Date();

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          loginId: user.loginId,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          lastLogin: user.lastLogin
        },
        token
      }
    });

    console.log(`✅ User logged in: ${email}`);

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed',
      message: 'Internal server error during login'
    });
  }
});

// Forgot password - Generate and send OTP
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

    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.json({
        success: true,
        message: 'If the email exists, an OTP has been sent'
      });
    }

    // Generate 6-digit OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Remove any existing OTPs for this user
    otpTokens = otpTokens.filter(t => t.userId !== user.id);

    // Add new OTP
    otpTokens.push({
      otp,
      userId: user.id,
      email: user.email,
      expiresAt
    });

    // Send OTP via email
    await EmailService.sendOTPEmail(email, user.firstName, otp);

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

// Reset password with OTP - combines verification and reset in one step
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

    // Find valid OTP (don't need verification step, verify directly)
    const otpRecord = otpTokens.find(t => 
      t.email.toLowerCase() === email.toLowerCase() && 
      t.otp === otp && 
      t.expiresAt > new Date()
    );

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        error: 'Invalid OTP',
        message: 'Invalid or expired OTP'
      });
    }

    // Find user
    const user = users.find(u => u.id === otpRecord.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashedPassword;

    // Remove used OTP
    otpTokens = otpTokens.filter(t => t.otp !== otp);

    // Send confirmation email
    await EmailService.sendPasswordChangeNotification(user.email, user.firstName);

    res.json({
      success: true,
      message: 'Password reset successfully',
      data: {
        passwordChanged: true,
        email: user.email,
        otpVerified: true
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

// Protected route middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Access token required',
      message: 'Please provide a valid access token'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        success: false,
        error: 'Invalid token',
        message: 'Token is invalid or expired'
      });
    }
    req.user = decoded;
    next();
  });
};

// Get user profile (protected route)
app.get('/api/auth/profile', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      }
    }
  });
});

// Debug endpoint
app.get('/api/debug/data', (req, res) => {
  res.json({
    success: true,
    data: {
      users: users.map(u => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        isVerified: u.isVerified,
        createdAt: u.createdAt,
        lastLogin: u.lastLogin
      })),
      totalUsers: users.length,
      activeOTPs: otpTokens.filter(t => t.expiresAt > new Date()).length,
      totalOTPs: otpTokens.length
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Enhanced Auth Server with OTP running on http://localhost:${PORT}`);
  console.log('📋 Available endpoints:');
  console.log('  POST /api/auth/register');
  console.log('  POST /api/auth/login');
  console.log('  POST /api/auth/forgot-password');
  console.log('  POST /api/auth/reset-password (with OTP)');
  console.log('  GET  /api/auth/profile (protected)');
  console.log('  GET  /api/debug/data');
  console.log('  GET  /health');
  console.log('');
  console.log('📧 Email Configuration:');
  console.log(`  From: ${GMAIL_USER}`);
  console.log(`  Status: ${GMAIL_APP_PASSWORD ? '✅ Configured' : '⚠️  Need App Password'}`);
  console.log('');
  if (!GMAIL_APP_PASSWORD) {
    console.log('🔧 To enable real email sending:');
    console.log('  1. Go to Google Account settings');
    console.log('  2. Enable 2-Factor Authentication');
    console.log('  3. Generate App Password for "Mail"');
    console.log('  4. Set GMAIL_APP_PASSWORD in the code');
  }
});

module.exports = app;