const mongoose = require('mongoose');
const user = require('../../models/userRegistserSchema.js');
const address = require('../../models/addressSchema.js');
const baggage = require('../../models/baggageSchema.js');

module.exports = {
    superAdminDashboard: async (req, res) => {
        try {
            return res.render('superAdminDashboard', {
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            console.log('error', error);
            req.flash('error', 'Internal server error')
            return res.redirect('/auth/login');
        }
    },
    allUsers: async (req, res) => {
        try {
            const allUsers = await user.find().populate('baggage').sort({ createdAt: -1 });
            return res.render('allUsers', {
                allUsers: allUsers,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            console.log('error', error);
            req.flash('error', 'Internal server error')
            return res.redirect('/auth/login');
        }
    },
    singleUser: async (req, res) => {
        try {
            const userId = req.params.id;
            const userData = await user.findById(userId).populate('address');
            const addressData = await address.find({ userId: userId }).sort({ createdAt: -1 });
            if (!userData || !userData.length === 0) {
                req.flash('error', 'User id not found')
                return res.redirect('/auth/login');
            }
            return res.render('singleUser', {
                user: userData,
                addressData: addressData,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            console.log('error', error);
            req.flash('error', 'Internal server error')
            return res.redirect('/auth/login');
        }
    },
    updateUser: async (req, res) => {
        try {
            const userId = req.params.id;
            const { role } = req.body;
            const userExists = await user.findById(userId);
            if (!userExists) {
                req.flash('error', 'Invalid user details')
                return res.redirect('/superadmin/allusers')
            }
            userExists.role = role;
            await userExists.save();
            req.flash('success', 'Role updated successfully');
            return res.redirect(`/superadmin/singleuser/${userId}`)
        } catch (error) {
            console.log('error', error);
            req.flash('error', 'Internal server error')
            return res.redirect('/auth/login');
        }
    }
}