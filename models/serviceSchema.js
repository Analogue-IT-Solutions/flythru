const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({ 
    title: { type: String, required: true },
    description: { type: String, required: true },
    dropoffTitle: { type: String, required: true },
    dropoffDescription: { type: String, required: true },
}, {
    timestamps: true
});

const services = mongoose.model('services', serviceSchema);

module.exports = services;