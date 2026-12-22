const mongoose = require('mongoose');

const cancellationSchema = mongoose.Schema({
    reasonForCancellation: { type: String, required: true }
}, {
    timestamps: true
});

const cancellation = mongoose.model('cancellation', cancellationSchema);

module.exports = cancellation;