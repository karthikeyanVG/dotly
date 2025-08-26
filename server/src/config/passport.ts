import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User, { IUser } from '../models/User';
import { env } from './env';
import logger from '../utils/logger';

passport.use(new GoogleStrategy({
  clientID: env.GOOGLE_CLIENT_ID || '',
  clientSecret: env.GOOGLE_CLIENT_SECRET || '',
  callbackURL: env.GOOGLE_CALLBACK_URL || '/api/v1/auth/google/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value;
    const googleId = profile.id;
    
    if (!email) {
      return done(new Error('No email found in Google profile'), undefined);
    }
    
    // Find user by googleId or email
    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    
    if (user) {
      // Update existing user
      if (!user.googleId) {
        user.googleId = googleId;
        user.provider = 'google';
      }
      if (!user.photoURL && profile.photos?.[0]?.value) {
        user.photoURL = profile.photos[0].value;
      }
      user.lastLogin = new Date();
      user.isEmailVerified = true; // Google accounts are pre-verified
      await user.save();
      
      logger.info(`User ${user.email} logged in via Google OAuth`);
      return done(null, user);
    }
    
    // Create new user
    const newUser = new User({
      googleId,
      name: profile.displayName || email.split('@')[0],
      email,
      photoURL: profile.photos?.[0]?.value,
      provider: 'google',
      isEmailVerified: true, // Google accounts are pre-verified
      lastLogin: new Date(),
    });
    
    await newUser.save();
    logger.info(`New user ${newUser.email} created via Google OAuth`);
    
    done(null, newUser);
  } catch (error) {
    logger.error('Google OAuth error:', error);
    done(error as Error, undefined);
  }
}));

// We're not using sessions, so these are not needed but required by passport
passport.serializeUser((user: any, done) => {
  done(null, user._id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

export default passport;