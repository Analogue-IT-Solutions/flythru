const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: false, unique: true },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    amount: { type: Number, required: false },
    status: { type: String, default: 'pending', required: false }
}, {
    timestamps: true
}); 

const transaction = mongoose.model('transaction', transactionSchema);

module.exports = transaction;