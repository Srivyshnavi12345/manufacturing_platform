import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { AuthenticationService, manufacturingLogger, createUserSchema, loginSchema } from '@manufacturing-system/shared';

const router = express.Router();
const prisma = new PrismaClient();

// User registration endpoint
router.post('/register', async (req: Request, res: Response) => {
  try {
    const validatedData = createUserSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'User already exists',
        message: 'A user with this email already exists'
      });
    }

    // Hash password and create user
    const hashedPassword = await AuthenticationService.hashPassword(validatedData.password);
    
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        password_hash: hashedPassword,
        role: validatedData.role,
        work_center_id: validatedData.work_center_id
      },
      select: {
        id: true,
        email: true,
        role: true,
        work_center_id: true,
        created_at: true
      }
    });

    // Generate tokens
    const accessToken = AuthenticationService.generateAccessToken({
      user_id: user.id,
      email: user.email,
      role: user.role,
      work_center_id: user.work_center_id
    });

    const refreshToken = AuthenticationService.generateRefreshToken(user.id);

    manufacturingLogger.info('User registered successfully', {
      userId: user.id,
      email: user.email,
      role: user.role
    });

    res.status(201).json({
      success: true,
      data: {
        user,
        tokens: {
          access_token: accessToken,
          refresh_token: refreshToken,
          token_type: 'Bearer',
          expires_in: 3600
        }
      },
      message: 'User registered successfully'
    });

  } catch (error) {
    manufacturingLogger.error('User registration failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      requestBody: req.body
    });

    if (error instanceof Error && error.message.includes('Validation')) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Registration failed',
      message: 'Unable to create user account'
    });
  }
});

// User login endpoint
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        password_hash: true,
        role: true,
        work_center_id: true,
        work_center: {
          select: {
            id: true,
            name: true,
            location: true
          }
        }
      }
    });

    if (!user) {
      manufacturingLogger.logSecurityEvent('LOGIN_ATTEMPT_INVALID_USER', 'unknown', {
        email,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Verify password
    const isValidPassword = await AuthenticationService.comparePassword(password, user.password_hash);

    if (!isValidPassword) {
      manufacturingLogger.logSecurityEvent('LOGIN_ATTEMPT_INVALID_PASSWORD', user.id, {
        email,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Generate tokens
    const accessToken = AuthenticationService.generateAccessToken({
      user_id: user.id,
      email: user.email,
      role: user.role,
      work_center_id: user.work_center_id
    });

    const refreshToken = AuthenticationService.generateRefreshToken(user.id);

    // Remove sensitive data
    const { password_hash, ...userWithoutPassword } = user;

    manufacturingLogger.info('User logged in successfully', {
      userId: user.id,
      email: user.email,
      role: user.role,
      workCenter: user.work_center?.name
    });

    res.json({
      success: true,
      data: {
        user: userWithoutPassword,
        tokens: {
          access_token: accessToken,
          refresh_token: refreshToken,
          token_type: 'Bearer',
          expires_in: 3600
        }
      },
      message: 'Login successful'
    });

  } catch (error) {
    manufacturingLogger.error('Login failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      email: req.body.email
    });

    if (error instanceof Error && error.message.includes('Validation')) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: 'Invalid email or password format'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Login failed',
      message: 'Unable to process login request'
    });
  }
});

// Token refresh endpoint
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token required',
        message: 'Please provide a refresh token'
      });
    }

    // Verify refresh token
    const decoded = AuthenticationService.verifyRefreshToken(refresh_token);

    // Get updated user information
    const user = await prisma.user.findUnique({
      where: { id: decoded.user_id },
      select: {
        id: true,
        email: true,
        role: true,
        work_center_id: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid refresh token',
        message: 'User not found'
      });
    }

    // Generate new access token
    const newAccessToken = AuthenticationService.generateAccessToken({
      user_id: user.id,
      email: user.email,
      role: user.role,
      work_center_id: user.work_center_id
    });

    manufacturingLogger.info('Token refreshed successfully', {
      userId: user.id,
      email: user.email
    });

    res.json({
      success: true,
      data: {
        access_token: newAccessToken,
        token_type: 'Bearer',
        expires_in: 3600
      },
      message: 'Token refreshed successfully'
    });

  } catch (error) {
    manufacturingLogger.logSecurityEvent('TOKEN_REFRESH_FAILED', 'unknown', {
      error: error instanceof Error ? error.message : 'Unknown error',
      ip: req.ip
    });

    res.status(401).json({
      success: false,
      error: 'Token refresh failed',
      message: 'Invalid or expired refresh token'
    });
  }
});

// Logout endpoint (invalidate tokens)
router.post('/logout', async (req: Request, res: Response) => {
  try {
    // In a production system, you would add the token to a blacklist
    // For now, we'll just log the logout event
    const authHeader = req.headers.authorization;
    if (authHeader) {
      try {
        const token = authHeader.substring(7);
        const decoded = AuthenticationService.verifyAccessToken(token);
        
        manufacturingLogger.info('User logged out successfully', {
          userId: decoded.user_id,
          email: decoded.email
        });
      } catch (error) {
        // Token already invalid, no need to do anything
      }
    }

    res.json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    manufacturingLogger.error('Logout failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    res.status(500).json({
      success: false,
      error: 'Logout failed',
      message: 'Unable to process logout request'
    });
  }
});

// Get current user profile
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'Please provide a valid token'
      });
    }

    const token = authHeader.substring(7);
    const decoded = AuthenticationService.verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.user_id },
      select: {
        id: true,
        email: true,
        role: true,
        work_center_id: true,
        created_at: true,
        updated_at: true,
        work_center: {
          select: {
            id: true,
            name: true,
            description: true,
            location: true,
            capacity_per_hour: true,
            efficiency_percentage: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        message: 'User account no longer exists'
      });
    }

    res.json({
      success: true,
      data: {
        user,
        permissions: decoded.permissions
      }
    });

  } catch (error) {
    manufacturingLogger.error('Get user profile failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    res.status(401).json({
      success: false,
      error: 'Authentication failed',
      message: 'Invalid or expired token'
    });
  }
});

export default router;