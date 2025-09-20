import { mockUsers, otpStorage } from '../../../data/mockUsers';

export const authService = {
  login: async (credentials) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const user = mockUsers.find(u => 
      (u.username === credentials.loginId || u.email === credentials.loginId) && 
      u.password === credentials.password
    );
    if (!user) throw new Error('Invalid login credentials');
    const { password, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token: `token_${user.id}` };
  },

  register: async (userData) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const exists = mockUsers.find(u => u.email === userData.email || u.username === userData.loginId);
    if (exists) throw new Error('User already exists');
    
    const newUser = {
      id: Date.now(),
      username: userData.loginId,
      email: userData.email,
      password: userData.password,
      full_name: userData.loginId,
      user_type: 'worker' // Default to worker for new registrations
    };
    mockUsers.push(newUser);
    const { password, ...userWithoutPassword } = newUser;
    return { user: userWithoutPassword, token: `token_${newUser.id}` };
  },

  forgotPassword: async (email) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const user = mockUsers.find(u => u.email === email);
    if (!user) throw new Error('Email not found');
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStorage[email] = { otp, expires: Date.now() + 300000 };
    
    // Log OTP to console for testing
    console.log(`🔐 OTP for ${email}: ${otp}`);
    console.log(`📧 Copy this OTP: ${otp}`);
    
    return { message: 'OTP sent to your email', otp }; // Return OTP for testing
  },

  resetPassword: async (email, otp, newPassword) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const stored = otpStorage[email];
    
    console.log('🔍 Verifying OTP:', { email, otp, stored });
    
    if (!stored) {
      throw new Error('No OTP found for this email. Please request a new OTP.');
    }
    
    if (stored.otp !== otp) {
      throw new Error('Invalid OTP. Please check the OTP and try again.');
    }
    
    if (Date.now() > stored.expires) {
      throw new Error('OTP has expired. Please request a new OTP.');
    }
    
    const user = mockUsers.find(u => u.email === email);
    if (user) {
      user.password = newPassword;
      delete otpStorage[email];
      console.log('✅ Password reset successfully');
      return { message: 'Password reset successfully' };
    }
    
    throw new Error('User not found');
  }
};
