import express from 'express';
import Link from '../models/Link';
import User from '../models/User';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';
import logger from '../utils/logger';

const router = express.Router();

// Validation schemas
const createLinkSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(100),
    url: z.string().url('Invalid URL format'),
    description: z.string().max(500).optional(),
    icon: z.string().optional(),
    order: z.number().int().min(0).optional(),
  }),
});

const updateLinkSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(100).optional(),
    url: z.string().url().optional(),
    description: z.string().max(500).optional(),
    icon: z.string().optional(),
    isActive: z.boolean().optional(),
    order: z.number().int().min(0).optional(),
  }),
});

// GET /api/v1/links - Get all user's links
router.get('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const links = await Link.find({ userId: req.user._id })
      .sort({ order: 1, createdAt: -1 });
    
    res.json({
      links,
      count: links.length,
      maxLinks: req.user.maxLinks || 20,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/links/public/:username - Get public links by username
router.get('/public/:username', async (req, res, next) => {
  try {
    // Find user by username or email
    const user = await User.findOne({
      $or: [
        { username: req.params.username },
        { email: req.params.username },
      ],
    }).select('name email photoURL bio username');

    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    // Get active links only
    const links = await Link.find({ 
      userId: user._id, 
      isActive: true 
    }).sort({ order: 1, createdAt: -1 })
      .select('-userId -__v');

    res.json({
      user: {
        name: user.name,
        username: user.username || user.email.split('@')[0],
        photoURL: user.photoURL,
        bio: user.bio,
      },
      links,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/links/:id - Get single link
router.get('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const link = await Link.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!link) {
      throw new AppError(404, 'LINK_NOT_FOUND', 'Link not found');
    }

    res.json(link);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/links - Create new link
router.post('/', requireAuth, validate(createLinkSchema), async (req: AuthRequest, res, next) => {
  try {
    // Check link limit
    const user = await User.findById(req.user._id);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    const linkCount = await Link.countDocuments({ userId: user._id });
    const maxLinks = user.maxLinks || 20;

    if (linkCount >= maxLinks) {
      throw new AppError(403, 'LINK_LIMIT_EXCEEDED', `Link limit (${maxLinks}) exceeded`);
    }

    // Get the highest order value
    const highestOrderLink = await Link.findOne({ userId: user._id })
      .sort({ order: -1 })
      .select('order');
    
    const order = req.body.order ?? (highestOrderLink ? highestOrderLink.order + 1 : 0);

    // Create new link
    const newLink = new Link({
      ...req.body,
      userId: user._id,
      order,
    });

    const savedLink = await newLink.save();

    // Update user's link count
    user.linkCount = linkCount + 1;
    await user.save();

    logger.info(`User ${user.email} created new link: ${savedLink.title}`);

    res.status(201).json(savedLink);
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/links/:id - Update link
router.put('/:id', requireAuth, validate(updateLinkSchema), async (req: AuthRequest, res, next) => {
  try {
    const updatedLink = await Link.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!updatedLink) {
      throw new AppError(404, 'LINK_NOT_FOUND', 'Link not found');
    }

    logger.info(`User ${req.user.email} updated link: ${updatedLink.title}`);

    res.json(updatedLink);
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/links/reorder - Reorder links
router.put('/reorder', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { linkIds } = req.body;

    if (!Array.isArray(linkIds)) {
      throw new AppError(400, 'INVALID_DATA', 'linkIds must be an array');
    }

    // Update order for each link
    const updates = linkIds.map((id, index) => 
      Link.findOneAndUpdate(
        { _id: id, userId: req.user._id },
        { order: index },
        { new: true }
      )
    );

    await Promise.all(updates);

    res.json({ message: 'Links reordered successfully' });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/links/:id - Delete link
router.delete('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const deletedLink = await Link.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!deletedLink) {
      throw new AppError(404, 'LINK_NOT_FOUND', 'Link not found');
    }

    // Update user's link count
    await User.findByIdAndUpdate(
      req.user._id, 
      { $inc: { linkCount: -1 } }
    );

    logger.info(`User ${req.user.email} deleted link: ${deletedLink.title}`);

    res.json({ message: 'Link deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/links/:id/click - Track link click
router.post('/:id/click', async (req, res, next) => {
  try {
    const link = await Link.findByIdAndUpdate(
      req.params.id,
      { 
        $inc: { clickCount: 1 },
        $set: { lastClickedAt: new Date() }
      },
      { new: true }
    );

    if (!link) {
      throw new AppError(404, 'LINK_NOT_FOUND', 'Link not found');
    }

    // Log click analytics (you could expand this)
    logger.info(`Link clicked: ${link.title} (${link.clickCount} total clicks)`);

    res.json({ 
      url: link.url,
      clickCount: link.clickCount 
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/links/analytics/summary - Get analytics summary
router.get('/analytics/summary', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const links = await Link.find({ userId: req.user._id });
    
    const totalClicks = links.reduce((sum, link) => sum + link.clickCount, 0);
    const activeLinks = links.filter(link => link.isActive).length;
    const topLinks = links
      .sort((a, b) => b.clickCount - a.clickCount)
      .slice(0, 5)
      .map(link => ({
        id: link._id,
        title: link.title,
        clickCount: link.clickCount,
      }));

    res.json({
      totalLinks: links.length,
      activeLinks,
      totalClicks,
      topLinks,
      averageClicksPerLink: links.length > 0 ? (totalClicks / links.length).toFixed(2) : 0,
    });
  } catch (error) {
    next(error);
  }
});

export default router;