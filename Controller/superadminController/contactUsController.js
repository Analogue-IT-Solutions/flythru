const contactUs = require('../../models/contactUsSchema.js');

module.exports = {
    allContactUs: async (req, res) => {
        try {
            const allContactUs = await contactUs.findOne().sort({ createdAt: -1 });
            return res.render('contactUs', {
                allContactUs: allContactUs,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    updateContactUs: async (req, res) => {
        try {
            const contactUsId = req.params.id;
            const contactUsExists = await contactUs.findById(contactUsId);
            if (!contactUsExists) {
                req.flash('error', 'Contact us is not found');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const { email, whatsapp, call } = req.body;
            let updateFields = {
                email: email || contactUsExists.email,
                whatsapp: whatsapp || contactUsExists.whatsapp,
                call: call || contactUsExists.call
            }
            const finalData = await contactUs.findByIdAndUpdate(contactUsId, updateFields, { new: true });
            if (!finalData) {
                req.flash('error', 'Error while updating contact us');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Contact us updated successfully');
            return res.redirect('/superadmin/contactus');
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    }
}