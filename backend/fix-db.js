const mongoose = require('mongoose');
require('dotenv').config();

async function fix() {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
    const col = mongoose.connection.collection('users');
    
    // Show current indexes
    const indexes = await col.indexes();
    console.log('Current indexes:', indexes.map(i => i.name));
    
    // Drop all indexes except _id
    try {
        await col.dropIndexes();
        console.log('Dropped all non-_id indexes OK');
    } catch(e) {
        console.log('dropIndexes error:', e.message);
    }
    
    // Fix empty string emails -> null so sparse index works
    const r = await col.updateMany({ email: '' }, { $set: { email: null } });
    console.log('Fixed empty string emails to null:', r.modifiedCount, 'docs');
    
    // Show docs
    const docs = await col.find({}).project({ name:1, email:1, phone:1, userId:1 }).toArray();
    console.log('Users in DB:');
    docs.forEach(d => console.log(' -', d.name, '| phone:', d.phone, '| userId:', d.userId, '| email:', d.email));
    
    await mongoose.disconnect();
    console.log('Done.');
}

fix().catch(console.error);
