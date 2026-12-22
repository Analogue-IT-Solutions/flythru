const mongoose = require('mongoose');

const faqsSchema = new mongoose.Schema({
    question: { type: String, required: true },
    answer: { type: String, required: true }
}, {
    timestamps: true
});

const faqs = mongoose.model('faqs', faqsSchema);

module.exports = faqs;