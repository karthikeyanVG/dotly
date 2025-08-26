import express from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { updateProfileSchema, changePasswordSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import User from '../models/User';

const router = express.Router();

// Get current user
router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photoURL: user.photoURL,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        provider: user.provider,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Update profile
router.patch('/me', requireAuth, validate(updateProfileSchema), async (req: AuthRequest, res, next) => {
  try {
    const { name, photoURL } = req.body;
    const user = await User.findById(req.user._id);
    
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    if (name !== undefined) user.name = name;
    if (photoURL !== undefined) user.photoURL = photoURL;
    
    await user.save();

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photoURL: user.photoURL,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        provider: user.provider,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Change password
router.post('/me/change-password', requireAuth, validate(changePasswordSchema), async (req: AuthRequest, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    // Check if user has a password (might be Google-only)
    if (!user.passwordHash) {
      throw new AppError(400, 'NO_PASSWORD', 'This account uses Google authentication only');
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect');
    }

    // Update password
    user.passwordHash = newPassword;
    await user.save();

    res.json({
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Delete account
router.delete('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    await user.deleteOne();

    res.json({
      message: 'Account deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;