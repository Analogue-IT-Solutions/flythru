const mongoose = require('mongoose');

const contactUsSchema = new mongoose.Schema({
    email: { type: String, required: true },
    whatsapp: { type: String, required: true },
    call: { type: String, required: true }
}, {
    timestamps: true
});

const contactUs = mongoose.model('contactUs', contactUsSchema);

module.exports = contactUs;