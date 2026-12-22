const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema({
    date: { type: Date, required: false },
    timeSlot: { type: String, required: false, unique: true },
    isActive: { type: Boolean, default: true }  
}, {
    timestamps: true
});

const timeSlot = mongoose.model('timeSlot', timeSlotSchema);

module.exports = timeSlot;