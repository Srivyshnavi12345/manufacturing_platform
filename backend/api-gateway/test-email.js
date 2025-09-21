const nodemailer = require('nodemailer');

// Test Gmail SMTP configuration
const GMAIL_USER = 'nutalapatisrikrishna85@gmail.com';
const GMAIL_APP_PASSWORD = 'srby gwoe hwbe inov';

async function testEmailSending() {
  console.log('🧪 Testing Gmail SMTP Configuration...');
  console.log(`📧 From: ${GMAIL_USER}`);
  console.log(`🔑 App Password: ${GMAIL_APP_PASSWORD ? 'Configured' : 'Missing'}`);
  
  try {
    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD
      }
    });

    console.log('📡 Verifying SMTP connection...');
    
    // Verify connection
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully!');

    // Send test email
    console.log('📤 Sending test email...');
    
    const testOTP = '123456';
    const testEmail = 'srisarhya@gmail.com';
    
    const mailOptions = {
      from: `Manufacturing Platform <${GMAIL_USER}>`,
      to: testEmail,
      subject: 'Test OTP - Manufacturing Platform',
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
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🏭 Manufacturing Platform</h1>
              <h2>Email Test - OTP System</h2>
            </div>
            
            <p>Hello,</p>
            
            <p>This is a test email to verify the OTP system is working correctly.</p>
            
            <div class="otp-box">
              <p><strong>Test OTP Code:</strong></p>
              <div class="otp-code">${testOTP}</div>
              <p><em>This is a test email</em></p>
            </div>
            
            <p>If you received this email, the SMTP configuration is working correctly!</p>
            
            <p>Best regards,<br><strong>Manufacturing Platform Team</strong></p>
            
            <hr style="margin: 20px 0;">
            <p style="text-align: center; color: #7f8c8d; font-size: 12px;">
              <em>Sent from: ${GMAIL_USER}</em><br>
              <em>Test Time: ${new Date().toISOString()}</em>
            </p>
          </div>
        </body>
        </html>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully!');
    console.log(`📧 Message ID: ${result.messageId}`);
    console.log(`📬 Sent to: ${testEmail}`);
    console.log(`🕐 Sent at: ${new Date().toISOString()}`);
    
    return true;

  } catch (error) {
    console.error('❌ Email test failed:');
    console.error('Error details:', error);
    
    if (error.code === 'EAUTH') {
      console.log('');
      console.log('🔧 Authentication failed. Common solutions:');
      console.log('1. Check if 2-Factor Authentication is enabled on Gmail');
      console.log('2. Verify the App Password is correct');
      console.log('3. Make sure you\'re using an App Password, not regular password');
      console.log('4. Try generating a new App Password');
    }
    
    if (error.code === 'ENOTFOUND') {
      console.log('');
      console.log('🌐 Network connection issue:');
      console.log('1. Check internet connection');
      console.log('2. Check if Gmail SMTP is blocked by firewall');
    }
    
    return false;
  }
}

// Run the test
console.log('🚀 Starting Gmail SMTP Test...');
testEmailSending()
  .then((success) => {
    if (success) {
      console.log('');
      console.log('🎉 Email test completed successfully!');
      console.log('📱 Check the inbox of srisarhya@gmail.com for the test email');
    } else {
      console.log('');
      console.log('💥 Email test failed. Please check the configuration.');
    }
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('💥 Unexpected error:', error);
    process.exit(1);
  });