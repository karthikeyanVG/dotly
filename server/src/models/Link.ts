import mongoose, { Schema, Document } from 'mongoose';

export interface ILink extends Document {
  title: string;
  url: string;
  description?: string;
  icon?: string;
  isActive: boolean;
  clickCount: number;
  order: number;
  userId: mongoose.Types.ObjectId;
  lastClickedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const LinkSchema: Schema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  url: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: function(v: string) {
        return /^https?:\/\//.test(v);
      },
      message: 'URL must start with http:// or https://'
    }
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
  },
  icon: {
    type: String,
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  clickCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  order: {
    type: Number,
    default: 0,
    min: 0,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  lastClickedAt: {
    type: Date,
  }
}, {
  timestamps: true,
});

// Compound index for efficient queries
LinkSchema.index({ userId: 1, isActive: 1, order: 1 });
LinkSchema.index({ userId: 1, clickCount: -1 }); // For analytics

export default mongoose.model<ILink>('Link', LinkSchema);