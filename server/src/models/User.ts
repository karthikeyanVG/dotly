import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcrypt';
import { env } from '../config/env';

export interface IUser extends Document {
  name: string;
  email: string;
  username?: string;
  bio?: string;
  passwordHash: string | null;
  provider: 'local' | 'google';
  googleId?: string;
  photoURL?: string;
  role: 'user' | 'admin';
  isEmailVerified: boolean;
  passwordResetTokenHash?: string;
  passwordResetTokenExp?: Date;
  emailVerificationTokenHash?: string;
  emailVerificationTokenExp?: Date;
  refreshTokenVersion: number;
  linkCount: number;
  maxLinks: number;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  
  // Methods
  comparePassword(candidatePassword: string): Promise<boolean>;
  incrementTokenVersion(): Promise<void>;
}

const UserSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  username: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true,
    match: [/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens'],
    maxlength: 30,
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 500,
  },
  passwordHash: {
    type: String,
    default: null,
  },
  provider: {
    type: String,
    enum: ['local', 'google'],
    required: true,
    default: 'local',
  },
  googleId: {
    type: String,
    sparse: true,
    index: true,
  },
  photoURL: {
    type: String,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  passwordResetTokenHash: {
    type: String,
  },
  passwordResetTokenExp: {
    type: Date,
  },
  emailVerificationTokenHash: {
    type: String,
  },
  emailVerificationTokenExp: {
    type: Date,
  },
  refreshTokenVersion: {
    type: Number,
    default: 0,
  },
  linkCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  maxLinks: {
    type: Number,
    default: 20,
    min: 0,
  },
  lastLogin: {
    type: Date,
  },
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.passwordHash;
      delete ret.passwordResetTokenHash;
      delete ret.emailVerificationTokenHash;
      delete ret.__v;
      return ret;
    },
  },
});

// Indexes
UserSchema.index({ email: 1 });
UserSchema.index({ username: 1 });
UserSchema.index({ googleId: 1 });
UserSchema.index({ createdAt: -1 });

// Pre-save middleware to hash password
UserSchema.pre<IUser>('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('passwordHash') || !this.passwordHash) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(env.BCRYPT_ROUNDS);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to compare password
UserSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  if (!this.passwordHash) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Method to increment token version (for refresh token invalidation)
UserSchema.methods.incrementTokenVersion = async function(): Promise<void> {
  this.refreshTokenVersion += 1;
  await this.save();
};

export default mongoose.model<IUser>('User', UserSchema);