const mongoose = require('mongoose');

const notificationsSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: false },
    token: { type: String, required: false },
    title: { type: String, required: false },
    body: { type: String, required: false },
    data: { type: Object, required: false },
}, { timestamps: true });

const notifications = mongoose.model('notifications', notificationsSchema);

module.exports = notifications;