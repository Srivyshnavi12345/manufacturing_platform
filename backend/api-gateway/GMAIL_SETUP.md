# Gmail SMTP Setup Guide for OTP Email System

## Step 1: Enable 2-Factor Authentication

1. Go to your Google Account: https://myaccount.google.com/
2. Click on "Security" in the left sidebar
3. Under "Signing in to Google", click on "2-Step Verification"
4. Follow the prompts to enable 2-Factor Authentication if not already enabled

## Step 2: Generate App Password

1. After enabling 2FA, go back to Security settings
2. Under "Signing in to Google", click on "App passwords"
3. Select "Mail" from the dropdown
4. Click "Generate"
5. Copy the 16-character password (it will look like: `abcd efgh ijkl mnop`)

## Step 3: Configure the Server

1. Open `auth-otp-server.js`
2. Find the line: `const GMAIL_APP_PASSWORD = '';`
3. Replace with your App Password: `const GMAIL_APP_PASSWORD = 'your-app-password-here';`

## Step 4: Test Email Sending

The server will automatically use Gmail SMTP when the App Password is configured.

## Important Security Notes

- Never share your App Password
- The App Password is different from your regular Gmail password
- You can revoke App Passwords anytime from Google Account settings
- Each app should have its own unique App Password

## Email Features Included

✅ **Welcome Email**: Sent when user registers
✅ **OTP Email**: Professional HTML template with security warnings  
✅ **Password Change Confirmation**: Sent after successful password reset
✅ **Fallback**: Console logging when email fails

## OTP System Features

✅ **6-digit numeric OTP**: Easy to type and remember
✅ **10-minute expiration**: Secure timeout
✅ **Single use**: OTP becomes invalid after verification
✅ **Email verification**: OTP must be verified before password reset
✅ **Professional templates**: Beautiful HTML emails

## Testing Flow (Simplified)

1. **Register**: POST /api/auth/register
2. **Request OTP**: POST /api/auth/forgot-password
3. **Reset Password with OTP**: POST /api/auth/reset-password (includes OTP verification)

## Endpoints

- `POST /api/auth/forgot-password` - Send OTP to email
- `POST /api/auth/reset-password` - Verify OTP and reset password in one step