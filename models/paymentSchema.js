const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    price: { type: String, required: false },
    finalAmount: { type: String, required: false }
}, {
    timestamps: true
});

const payment = mongoose.model('payment', paymentSchema);

module.exports = payment;