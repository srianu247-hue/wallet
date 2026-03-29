const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

/**
 * @route   POST /api/users/register
 * @desc    Register a new user
 * @access  Public
 */
/**
 * @route   POST /api/users/login
 * @desc    Login user with password
 * @access  Public
 */
router.post('/login', async (req, res) => {
    try {
        const { userId, password } = req.body;

        // Validation
        if (!userId || !password) {
            return res.status(400).json({
                success: false,
                message: 'User ID and password are required'
            });
        }

        // Normalize phone: strip leading +91 or 91 so bare 10-digit works too
        const stripped = userId.replace(/^\+?91/, '');
        const withPrefix = '+91 ' + stripped;
        const withPrefix2 = '+91' + stripped;

        // Search by userId, phone (various formats), or email
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { phone: userId },
                { phone: stripped },
                { phone: withPrefix },
                { phone: withPrefix2 },
                { email: userId }
            ]
        });

        if (!user) {
            console.log('Login failed - user not found for identifier:', userId);
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Validate password (plain text comparison)
        if (user.password !== password) {
            console.log('Login failed - wrong password for user:', user.name);
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        console.log('Login success for:', user.name);
        res.json({
            success: true,
            message: 'Login successful',
            data: {
                userId: user.userId || user._id.toString(),
                name: user.name,
                phone: user.phone,
                balance: user.balance || user.walletBalance || 0,
                fingerprintRegistered: user.fingerprintRegistered
            }
        });

    } catch (error) {
        console.error('Error logging in:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});


/**
 * @route   POST /api/users/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', async (req, res) => {
    try {
        console.log('Registration request body:', req.body);
        const { userId, name, phone, email, balance, password } = req.body;

        // Validation
        if (!userId || !name || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: 'User ID, name, phone, and password are required'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ $or: [{ userId }, { phone }] });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this ID or phone already exists'
            });
        }

        // Create new user
        const user = new User({
            userId,
            name,
            phone,
            password,
            email: email || undefined,
            balance: balance || 0
        });

        await user.save();

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                userId: user.userId,
                name: user.name,
                phone: user.phone,
                balance: user.balance
            }
        });

    } catch (error) {
        console.error('Error registering user:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/users/:userId/trips
 * @desc    Get user trip history
 * @access  Public
 */
router.get('/:userId/trips', async (req, res) => {
    try {
        const { userId } = req.params;
        const Trip = require('../models/Trip');

        // Look for user first
        const user = await User.findOne({
            $or: [
                { userId: userId },
                { _id: mongoose.isValidObjectId(userId) ? userId : null }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const normalizedUserId = user._id.toString();

        // Search for trips using both user._id and user.userId (for old data)
        const trips = await Trip.find({
            $or: [
                { userId: user.userId },
                { userId: normalizedUserId }
            ]
        }).sort({ createdAt: -1 });

        // Also fetch from Transaction collection
        const transactions = await Transaction.find({
            $or: [
                { userId: user.userId },
                { userId: normalizedUserId }
            ]
        }).sort({ timestamp: -1 });

        // Combine and map to a unified format for history
        // Convert Trips to same format as Transaction for history
        const tripTransactions = trips.map(trip => ({
            _id: trip._id,
            userId: trip.userId,
            amount: trip.fareAmount || 0,
            type: 'debit',
            description: `Bus fare: ${trip.pickupLocation?.name || 'Unknown'} → ${trip.dropLocation?.name || 'In Progress'}`,
            status: trip.status === 'completed' ? 'completed' : 'pending',
            timestamp: trip.createdAt,
            distance: trip.distanceKm || 0
        }));

        // Use transactions as base and add any unique trips not already captured by transactions
        // (assuming the scan logic will soon capture transactions too)
        const combined = [...transactions, ...tripTransactions].sort((a, b) => 
            new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt)
        );

        res.json({
            success: true,
            count: combined.length,
            data: combined
        });

    } catch (error) {
        console.error('Error fetching trips:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/users/:userId
 * @desc    Get user by ID
 * @access  Public
 */
router.get('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await User.findOne({
            $or: [
                { userId: userId },
                { _id: mongoose.isValidObjectId(userId) ? userId : null }
            ]
        }).populate('fingerprintId');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/users
 * @desc    Get all users
 * @access  Public
 */
router.get('/', async (req, res) => {
    try {
        const users = await User.find({ status: 'active' })
            .select('-__v')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: users.length,
            data: users
        });

    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/users/:userId
 * @desc    Update user information
 * @access  Public
 */
router.put('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const updates = req.body;

        // Don't allow updating userId or fingerprintId directly
        delete updates.userId;
        delete updates.fingerprintId;

        const user = await User.findOneAndUpdate(
            { userId },
            { ...updates, updatedAt: Date.now() },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'User updated successfully',
            data: user
        });

    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/users/:userId/recharge
 * @desc    Recharge user wallet
 * @access  Public
 */
router.post('/:userId/recharge', async (req, res) => {
    try {
        const { userId } = req.params;
        const { amount } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid amount is required'
            });
        }

        const user = await User.findOne({
            $or: [
                { userId: userId },
                { _id: mongoose.isValidObjectId(userId) ? userId : null }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const currentBalance = user.balance || user.walletBalance || 0;
        const newBalance = currentBalance + parseFloat(amount);
        
        // Record Transaction
        const transaction = new Transaction({
            userId: user._id.toString(),
            amount: parseFloat(amount),
            type: 'credit',
            description: 'Wallet Recharge',
            balanceBefore: currentBalance,
            balanceAfter: newBalance,
            status: 'completed'
        });
        await transaction.save();

        user.balance = newBalance;
        user.walletBalance = newBalance;
        await user.save();

        res.json({
            success: true,
            message: 'Wallet recharged successfully',
            data: {
                userId: user.userId || user._id.toString(),
                newBalance: user.balance,
                amountAdded: amount
            }
        });

    } catch (error) {
        console.error('Error recharging wallet:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/users/:userId/deduct
 * @desc    Deduct amount from user wallet
 * @access  Public
 */
router.post('/:userId/deduct', async (req, res) => {
    try {
        const { userId } = req.params;
        const { amount } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid amount is required'
            });
        }

        const user = await User.findOne({
            $or: [
                { userId: userId },
                { _id: mongoose.isValidObjectId(userId) ? userId : null }
            ]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const currentBalance = user.balance || user.walletBalance || 0;
        if (currentBalance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        const newBalance = currentBalance - parseFloat(amount);
        
        // Record Transaction
        const transaction = new Transaction({
            userId: user._id.toString(),
            amount: parseFloat(amount),
            type: 'debit',
            description: 'Manual Deduction / Payment',
            balanceBefore: currentBalance,
            balanceAfter: newBalance,
            status: 'completed'
        });
        await transaction.save();

        user.balance = newBalance;
        user.walletBalance = newBalance;
        await user.save();

        res.json({
            success: true,
            message: 'Amount deducted successfully',
            data: {
                userId: user.userId || user._id.toString(),
                newBalance: user.balance,
                amountDeducted: amount
            }
        });

    } catch (error) {
        console.error('Error deducting from wallet:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});


module.exports = router;
