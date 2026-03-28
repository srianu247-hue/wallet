const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: false,   // not required — old seeded docs may not have it
        sparse: true,
        index: true
    },
    name: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: false,
        sparse: true       // allows multiple null/missing emails
    },
    password: {
        type: String,
        required: true
    },
    // Support both field names used across seeded data and new registrations
    walletBalance: {
        type: Number,
        default: 0,
        min: 0
    },
    balance: {
        type: Number,
        default: 0,
        min: 0
    },
    fingerprintRegistered: {
        type: Boolean,
        default: false
    },
    // fingerprintId stored as String in seeded data (e.g. "FP_TEST_001")
    fingerprintId: {
        type: String,
        required: false
    },
    activeTrip: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trip',
        default: null
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'suspended'],
        default: 'active'
    }
}, {
    timestamps: true,
    strict: false   // don't strip unknown fields from DB documents
});

const User = mongoose.model('User', userSchema);

module.exports = User;
