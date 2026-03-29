const mongoose = require('mongoose');
require('dotenv').config();
const Transaction = require('./models/Transaction');

const data = [
  {
    userId: "69b150fd50e0eaf1a7b39ee6", // Anonymous
    amount: 32.68,
    type: "debit",
    description: "Bus fare: 13.057025, 80.143686 → 13.101998, 80.287266",
    balanceBefore: 9899.1,
    balanceAfter: 9866.42,
    status: "completed",
    timestamp: "2026-03-25T17:36:32.004+00:00"
  },
  {
    userId: "69b150fc50e0eaf1a7b39ee0", // Varshini
    amount: 33.06,
    type: "debit",
    description: "Bus fare: 13.057017, 80.143692 → 13.082412, 80.294039",
    balanceBefore: 365.12000000000006,
    balanceAfter: 332.06000000000006,
    status: "completed",
    timestamp: "2026-03-27T11:28:39.779+00:00"
  },
  {
    userId: "69b150fc50e0eaf1a7b39ee0", // Varshini
    amount: 10,
    type: "debit",
    description: "Bus fare: 13.057020, 80.143690 → 13.057029, 80.143682",
    balanceBefore: 332.06000000000006,
    balanceAfter: 322.06000000000006,
    status: "completed",
    timestamp: "2026-03-27T11:29:53.378+00:00"
  },
  {
    userId: "69b150fc50e0eaf1a7b39ee3", // Tanisha
    amount: 10,
    type: "debit",
    description: "Bus fare: 13.057059, 80.143686 → 13.057033, 80.143572",
    balanceBefore: 919.98,
    balanceAfter: 909.98,
    status: "completed",
    timestamp: "2026-03-27T11:32:20.580+00:00"
  },
  {
    userId: "69b150fc50e0eaf1a7b39edd", // Srinithi
    amount: 10,
    type: "debit",
    description: "Bus fare: 13.063019, 80.269054 → 13.101857, 80.271505",
    balanceBefore: 236.55999999999992,
    balanceAfter: 226.55999999999992,
    status: "completed",
    timestamp: "2026-03-27T11:32:56.694+00:00"
  },
  {
    userId: "69b150fc50e0eaf1a7b39edd", // Srinithi
    amount: 10,
    type: "debit",
    description: "Bus fare: 13.057000, 80.143685 → 13.057017, 80.143692",
    balanceBefore: 226.55999999999992,
    balanceAfter: 216.55999999999992,
    status: "completed",
    timestamp: "2026-03-28T12:15:07.911+00:00"
  }
];

async function seed() {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected OK');

    // Add _id field to the objects to keep their IDs consistent if possible
    // Wait, the user's data provided in text had IDs like 69c41d2071af1d4f1aa62f7c
    // I'll try to preserve them if I can, but let's just insert as new for simplicity
    // unless the user specifically wants the same IDs for consistency between devices.

    for (const item of data) {
       const existing = await Transaction.findOne({ userId: item.userId, timestamp: item.timestamp });
       if (!existing) {
         const t = new Transaction(item);
         await t.save();
         console.log('Inserted transaction for', item.userId);
       } else {
         console.log('Transaction already exists for', item.userId);
       }
    }

    console.log('Seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();
