const mongoose = require('mongoose');

const feedBackSchema = new mongoose.Schema({ 
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, 
    email: { type: String, required: false, unique: true },
    phoneNumber: { type: Number, required: false },
    name: { type: String, required: false },
    ratingStars: { type: String, required: false },
    comment: { type: String, required: true }
}, {
    timestamps: true
});

const feedback = mongoose.model('feedback', feedBackSchema);

module.exports = feedback;