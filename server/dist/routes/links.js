"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const Link_1 = __importDefault(require("../models/Link"));
const User_1 = __importDefault(require("../models/User"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// GET /api/links - Get all user's links
router.get('/', auth_1.authenticate, (async (req, res) => {
    try {
        const links = await Link_1.default.find({ userId: req.user._id, isActive: true }).sort({ createdAt: -1 });
        res.json(links);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}));
// GET /api/links/:id - Get single link
router.get('/:id', auth_1.authenticate, (async (req, res) => {
    try {
        const link = await Link_1.default.findOne({ _id: req.params.id, userId: req.user._id });
        if (!link) {
            return res.status(404).json({ message: 'Link not found' });
        }
        res.json(link);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}));
// POST /api/links - Create new link
router.post('/', auth_1.authenticate, auth_1.checkLinkLimit, (async (req, res) => {
    try {
        const { title, url, description } = req.body;
        if (!title || !url) {
            return res.status(400).json({ message: 'Title and URL are required' });
        }
        const newLink = new Link_1.default({
            title,
            url,
            description,
            userId: req.user._id
        });
        const savedLink = await newLink.save();
        // Update user's link count
        await User_1.default.findByIdAndUpdate(req.user._id, { $inc: { linkCount: 1 } });
        res.status(201).json(savedLink);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}));
// PUT /api/links/:id - Update link
router.put('/:id', auth_1.authenticate, (async (req, res) => {
    try {
        const { title, url, description, isActive } = req.body;
        const updatedLink = await Link_1.default.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { title, url, description, isActive }, { new: true, runValidators: true });
        if (!updatedLink) {
            return res.status(404).json({ message: 'Link not found' });
        }
        res.json(updatedLink);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}));
// DELETE /api/links/:id - Delete link
router.delete('/:id', auth_1.authenticate, (async (req, res) => {
    try {
        const deletedLink = await Link_1.default.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!deletedLink) {
            return res.status(404).json({ message: 'Link not found' });
        }
        // Update user's link count
        await User_1.default.findByIdAndUpdate(req.user._id, { $inc: { linkCount: -1 } });
        res.json({ message: 'Link deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}));
// POST /api/links/:id/click - Increment click count
router.post('/:id/click', (async (req, res) => {
    try {
        const link = await Link_1.default.findByIdAndUpdate(req.params.id, { $inc: { clickCount: 1 } }, { new: true });
        if (!link) {
            return res.status(404).json({ message: 'Link not found' });
        }
        res.json(link);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}));
exports.default = router;
