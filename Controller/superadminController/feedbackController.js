const mongoose = require('mongoose');
const feedback = require('../../models/feedBackSchema');
const user = require('../../models/userRegistserSchema.js');

module.exports = {
    allFeedBacks: async (req, res) => {
        try {
            const allFeedBacks = await feedback.find().sort({ createdAt: -1 });
            return res.render('feedback', {
                allFeedBacks: allFeedBacks,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            console.log('error', error)
            req.flash('error', 'Internal server error');
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
}