import nodemailer from 'nodemailer';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;
  private config: EmailConfig;

  constructor() {
    this.config = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      password: process.env.SMTP_PASSWORD || '',
      from: process.env.SMTP_FROM || 'noreply@manufacturing-system.com'
    };

    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth: {
        user: this.config.user,
        pass: this.config.password,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      const mailOptions = {
        from: this.config.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text
      };

      await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully', { to: options.to, subject: options.subject });
      return true;
    } catch (error) {
      console.error('Email sending failed', error);
      return false;
    }
  }

  async sendPasswordResetEmail(email: string, resetToken: string, userName: string): Promise<boolean> {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Password Reset - Manufacturing System</title>
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background-color: #f9fafb; }
          .button { background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .footer { background-color: #374151; color: white; padding: 20px; text-align: center; font-size: 14px; }
          .warning { background-color: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 6px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏭 Manufacturing System</h1>
            <h2>Password Reset Request</h2>
          </div>
          
          <div class="content">
            <h3>Hello ${userName},</h3>
            
            <p>We received a request to reset your password for your Manufacturing System account.</p>
            
            <p>Click the button below to reset your password:</p>
            
            <a href="${resetUrl}" class="button">Reset Password</a>
            
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #2563eb;">${resetUrl}</p>
            
            <div class="warning">
              <strong>⚠️ Security Notice:</strong>
              <ul>
                <li>This link will expire in 1 hour for security reasons</li>
                <li>If you didn't request this reset, please ignore this email</li>
                <li>Never share this link with anyone</li>
              </ul>
            </div>
            
            <p>If you have any questions, please contact your system administrator.</p>
            
            <p>Best regards,<br>Manufacturing System Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; 2025 Manufacturing Management System. All rights reserved.</p>
            <p>This is an automated message, please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Password Reset Request - Manufacturing System
      
      Hello ${userName},
      
      We received a request to reset your password for your Manufacturing System account.
      
      Please visit the following link to reset your password:
      ${resetUrl}
      
      This link will expire in 1 hour for security reasons.
      
      If you didn't request this reset, please ignore this email.
      
      Best regards,
      Manufacturing System Team
    `;

    return this.sendEmail({
      to: email,
      subject: '🔑 Password Reset - Manufacturing System',
      html,
      text
    });
  }

  async sendWelcomeEmail(email: string, userName: string, loginId: string, temporaryPassword: string): Promise<boolean> {
    const loginUrl = `${process.env.FRONTEND_URL}/login`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Welcome to Manufacturing System</title>
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background-color: #059669; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background-color: #f9fafb; }
          .credentials { background-color: #dbeafe; border: 1px solid #3b82f6; padding: 20px; border-radius: 6px; margin: 20px 0; }
          .button { background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
          .footer { background-color: #374151; color: white; padding: 20px; text-align: center; font-size: 14px; }
          .warning { background-color: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 6px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏭 Manufacturing System</h1>
            <h2>Welcome to Your Account!</h2>
          </div>
          
          <div class="content">
            <h3>Hello ${userName},</h3>
            
            <p>Welcome to the Manufacturing Management System! Your account has been successfully created.</p>
            
            <div class="credentials">
              <h4>📝 Your Login Credentials:</h4>
              <p><strong>Login ID:</strong> ${loginId}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Temporary Password:</strong> <code>${temporaryPassword}</code></p>
            </div>
            
            <a href="${loginUrl}" class="button">Login to Your Account</a>
            
            <div class="warning">
              <strong>🔒 Security Reminder:</strong>
              <ul>
                <li>Please change your password after your first login</li>
                <li>Keep your login credentials secure</li>
                <li>Never share your password with others</li>
                <li>Contact your administrator if you have any issues</li>
              </ul>
            </div>
            
            <h4>🚀 Getting Started:</h4>
            <ol>
              <li>Click the "Login to Your Account" button above</li>
              <li>Enter your credentials</li>
              <li>Change your temporary password</li>
              <li>Explore your dashboard and features</li>
            </ol>
            
            <p>If you have any questions, please contact your system administrator.</p>
            
            <p>Best regards,<br>Manufacturing System Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; 2025 Manufacturing Management System. All rights reserved.</p>
            <p>This is an automated message, please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: email,
      subject: '🎉 Welcome to Manufacturing System - Account Created',
      html
    });
  }

  async sendPasswordChangeNotification(email: string, userName: string): Promise<boolean> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Password Changed - Manufacturing System</title>
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background-color: #059669; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px; background-color: #f9fafb; }
          .footer { background-color: #374151; color: white; padding: 20px; text-align: center; font-size: 14px; }
          .security-notice { background-color: #f3e8ff; border: 1px solid #8b5cf6; padding: 15px; border-radius: 6px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏭 Manufacturing System</h1>
            <h2>Password Changed Successfully</h2>
          </div>
          
          <div class="content">
            <h3>Hello ${userName},</h3>
            
            <p>This is to confirm that your password has been successfully changed.</p>
            
            <div class="security-notice">
              <h4>🔐 Security Information:</h4>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Account:</strong> ${email}</p>
            </div>
            
            <p>If you did not make this change, please contact your system administrator immediately.</p>
            
            <p>Best regards,<br>Manufacturing System Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; 2025 Manufacturing Management System. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: email,
      subject: '🔒 Password Changed - Manufacturing System',
      html
    });
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('Email service connection verified successfully');
      return true;
    } catch (error) {
      console.error('Email service connection failed', error);
      return false;
    }
  }
}