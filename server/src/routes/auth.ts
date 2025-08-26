import express from 'express';
import passport from 'passport';
import User from '../models/User';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} from '../utils/jwt';
import {
  generateRandomToken,
  hashToken,
  verifyTokenHash,
  generateTokenExpiry,
  isTokenExpired,
} from '../utils/tokens';
import {
  sendPasswordResetEmail,
  sendEmailVerification,
  sendWelcomeEmail,
} from '../utils/email';
import { validate } from '../middleware/validation';
import { requireAuth } from '../middleware/auth';
import {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
  verifyEmailSchema,
} from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import logger from '../utils/logger';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';

const router = express.Router();
const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

// Signup endpoint
router.post('/signup', validate(signupSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new AppError(409, 'USER_EXISTS', 'User already exists with this email');
    }

    // Create new user
    const user = new User({
      name,
      email,
      passwordHash: password,
      provider: 'local',
      isEmailVerified: false,
    });

    await user.save();

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    
    // Set refresh token cookie
    setRefreshTokenCookie(res, refreshToken);

    // Send verification email (async, don't await)
    if (env.EMAIL_VERIFICATION_URL) {
      const verificationToken = generateRandomToken();
      const hashedToken = await hashToken(verificationToken);
      
      user.emailVerificationTokenHash = hashedToken;
      user.emailVerificationTokenExp = generateTokenExpiry(24 * 60); // 24 hours
      await user.save();
      
      sendEmailVerification(email, name, verificationToken).catch((err) => {
        logger.error('Failed to send verification email:', err);
      });
    } else {
      // Auto-verify in development
      user.isEmailVerified = true;
      await user.save();
    }

    // Send welcome email (async, don't await)
    sendWelcomeEmail(email, name).catch((err) => {
      logger.error('Failed to send welcome email:', err);
    });

    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photoURL: user.photoURL,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
      message: 'Account created successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Login endpoint
router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    // Check if user has a password (might be Google-only)
    if (!user.passwordHash) {
      throw new AppError(401, 'INVALID_LOGIN_METHOD', 'Please login with Google');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    
    // Set refresh token cookie
    setRefreshTokenCookie(res, refreshToken);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photoURL: user.photoURL,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
    });
  } catch (error) {
    next(error);
  }
});

// Refresh token endpoint
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      throw new AppError(401, 'NO_REFRESH_TOKEN', 'No refresh token provided');
    }

    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken);
    
    // Find user and check token version
    const user = await User.findById(payload.userId);
    if (!user) {
      throw new AppError(401, 'USER_NOT_FOUND', 'User not found');
    }

    if (user.refreshTokenVersion !== payload.tokenVersion) {
      throw new AppError(401, 'TOKEN_REVOKED', 'Token has been revoked');
    }

    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    
    // Rotate refresh token
    setRefreshTokenCookie(res, newRefreshToken);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photoURL: user.photoURL,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken: newAccessToken,
    });
  } catch (error) {
    next(error);
  }
});

// Logout endpoint
router.post('/logout', requireAuth, async (req: any, res, next) => {
  try {
    // Increment token version to invalidate all refresh tokens
    await req.user.incrementTokenVersion();
    
    // Clear refresh token cookie
    clearRefreshTokenCookie(res);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Google OAuth - Redirect flow
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
  passport.authenticate('google', { session: false }),
  async (req: any, res) => {
    try {
      const user = req.user;
      
      // Generate tokens
      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);
      
      // Set refresh token cookie
      setRefreshTokenCookie(res, refreshToken);
      
      // Redirect to client with access token
      res.redirect(`${env.CLIENT_ORIGIN}/auth/callback?token=${accessToken}`);
    } catch (error) {
      logger.error('Google callback error:', error);
      res.redirect(`${env.CLIENT_ORIGIN}/auth/error`);
    }
  }
);

// Google OAuth - REST endpoint (for ID token from client)
router.post('/google/token', validate(googleAuthSchema), async (req, res, next) => {
  try {
    const { idToken } = req.body;

    // Verify Google ID token
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      throw new AppError(401, 'INVALID_TOKEN', 'Invalid Google ID token');
    }

    const { sub: googleId, email, name, picture } = payload;

    // Find or create user
    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (user) {
      // Update existing user
      if (!user.googleId) {
        user.googleId = googleId;
        user.provider = 'google';
      }
      if (!user.photoURL && picture) {
        user.photoURL = picture;
      }
      user.lastLogin = new Date();
      user.isEmailVerified = true; // Google accounts are pre-verified
      await user.save();
    } else {
      // Create new user
      user = new User({
        googleId,
        email,
        name: name || email!.split('@')[0],
        photoURL: picture,
        provider: 'google',
        isEmailVerified: true,
      });
      await user.save();
      
      // Send welcome email
      sendWelcomeEmail(email!, name!).catch((err) => {
        logger.error('Failed to send welcome email:', err);
      });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    
    // Set refresh token cookie
    setRefreshTokenCookie(res, refreshToken);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photoURL: user.photoURL,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
    });
  } catch (error) {
    next(error);
  }
});

// Forgot password endpoint
router.post('/forgot-password', validate(forgotPasswordSchema), async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if user exists
      return res.json({
        message: 'If an account exists with this email, a password reset link has been sent',
      });
    }

    // Check if user uses Google-only auth
    if (user.provider === 'google' && !user.passwordHash) {
      return res.json({
        message: 'This account uses Google authentication. Please sign in with Google.',
      });
    }

    // Generate reset token
    const resetToken = generateRandomToken();
    const hashedToken = await hashToken(resetToken);

    user.passwordResetTokenHash = hashedToken;
    user.passwordResetTokenExp = generateTokenExpiry(30); // 30 minutes
    await user.save();

    // Send reset email
    await sendPasswordResetEmail(user.email, user.name, resetToken);

    res.json({
      message: 'If an account exists with this email, a password reset link has been sent',
    });
  } catch (error) {
    next(error);
  }
});

// Reset password endpoint
router.post('/reset-password', validate(resetPasswordSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body;

    // Find user with valid reset token
    const users = await User.find({
      passwordResetTokenHash: { $exists: true },
      passwordResetTokenExp: { $gt: new Date() },
    });

    let validUser = null;
    for (const user of users) {
      if (await verifyTokenHash(token, user.passwordResetTokenHash!)) {
        validUser = user;
        break;
      }
    }

    if (!validUser) {
      throw new AppError(400, 'INVALID_TOKEN', 'Invalid or expired reset token');
    }

    // Update password
    validUser.passwordHash = password;
    validUser.passwordResetTokenHash = undefined;
    validUser.passwordResetTokenExp = undefined;
    await validUser.save();

    res.json({
      message: 'Password has been reset successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Verify email endpoint
router.post('/verify-email', validate(verifyEmailSchema), async (req, res, next) => {
  try {
    const { token } = req.body;

    // Find user with valid verification token
    const users = await User.find({
      emailVerificationTokenHash: { $exists: true },
      emailVerificationTokenExp: { $gt: new Date() },
      isEmailVerified: false,
    });

    let validUser = null;
    for (const user of users) {
      if (await verifyTokenHash(token, user.emailVerificationTokenHash!)) {
        validUser = user;
        break;
      }
    }

    if (!validUser) {
      throw new AppError(400, 'INVALID_TOKEN', 'Invalid or expired verification token');
    }

    // Verify email
    validUser.isEmailVerified = true;
    validUser.emailVerificationTokenHash = undefined;
    validUser.emailVerificationTokenExp = undefined;
    await validUser.save();

    res.json({
      message: 'Email verified successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;