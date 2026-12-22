const mongoose = require('mongoose');
const faqs = require('../../models/faqsSchema.js');

module.exports = {
    SingleFaqs: async (req, res) => {
        try {
            const allFaqs = await faqs.find().sort({ createdAt: -1 });
            return res.render('faqs', {
                allFaqs: allFaqs,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    addFaqs: async (req, res) => {
        try {
            const { question, answer } = req.body;
            if (!question || !answer) {
                req.flash('error', 'Fields are missing');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const newFaqs = await faqs.create({ question: question, answer: answer });
            if (!newFaqs) {
                req.flash('error', 'Error while uploading Faqs')
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'FAQ added successfully');
            return res.redirect('/superadmin/allfaqs');
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    udpateFaqs: async (req, res) => {
        try {
            const faqId = req.params.id;
            const  { question, answer } = req.body;
            const faqExists = await faqs.findById(faqId);
            if (!faqExists) {
                req.flash('error', 'Faq is not found');
                return res.redirect('/superadmin/superadmindashboard')
            }
            faqExists.question = question || faqExists.question,
            faqExists.answer = answer || faqExists.answer,
            await faqExists.save();
            req.flash('success', 'FAQ updated successfully');
            return res.redirect('/superadmin/allfaqs')
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    }, 
    deleteFaqs: async (req, res) => {
        try {
            const faqId = req.params.id;
            const faqExists = await faqs.findById(faqId);
            if (!faqExists) {
                req.flash('error', 'Faq is not found');
                return res.redirect('/superadmin/superadmindashboard')
            }
            const finalData = await faqs.findByIdAndDelete(faqId);
            if (!finalData) {
                req.flash('error', 'Error while deleting the FAQ')
                return res.redirect('/superadmin/superadmindashboard')
            }
            req.flash('success', 'FAQ deleted successfully')
            return res.redirect('/superadmin/allfaqs');
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    }
}