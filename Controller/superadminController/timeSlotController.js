const mongoose = require('mongoose');
const timeSlots = require('../../models/timeSlotSchema.js');

module.exports = {
    // allTimeSlots: async (req, res) => {
    //     try {
    //         const allSlots = await timeSlots.find();
    //         return res.render('timeSlot', {
    //             allSlots: allSlots,
    //             success: req.flash('success'),
    //             error: req.flash('error')
    //         })
    //     } catch (error) {
    //         console.log('error', error);
    //         return res.redirect('/superadmin/superadmindashboard');
    //     }
    // },
    allTimeSlots: async (req, res) => {
        try {
            const allSlots = await timeSlots.find().lean();
            let groupedSlots = {};
            allSlots.forEach(slot => {
                if (!slot.date) {
                    console.error("Error: Time slot found without a date:", slot);
                    return;
                }
                let dateKey = new Date(slot.date).toISOString().split('T')[0];
                if (!groupedSlots[dateKey]) {
                    groupedSlots[dateKey] = { date: slot.date, slots: [] };
                }
                groupedSlots[dateKey].slots.push({
                    timeSlot: slot.timeSlot,
                    isActive: slot.isActive,
                    _id: slot._id
                });
            });
            return res.render('timeSlot', {
                groupedSlots: Object.values(groupedSlots),
                success: req.flash('success'),
                error: req.flash('error')
            });
        } catch (error) {
            console.error('Error fetching time slots:', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    addTimeSlots: async (req, res) => {
        try {
            const { timeSlot, date } = req.body;
            if (!timeSlot) {
                req.flash('error', 'Time field should not be empty');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const timeExists = await timeSlots.findOne({ timeSlot: timeSlot });
            if (timeExists) {
                req.flash('error', 'This time is already existed');
                return res.redirect('/superadmin/alltimeslots');
            }
            const finalData = await timeSlots.create({ timeSlot: timeSlot, date: date });
            if (!finalData) {
                req.flash('error', 'Error while creating the time slot');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Time slot added successfully');
            return res.redirect('/superadmin/alltimeslots');
        } catch (error) {
            console.log('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    deleteTimeSlot: async (req, res) => {
        try {
            const timeSlotId = req.params.id;
            const timeSlotExists = await timeSlots.findById(timeSlotId);
            if (!timeSlotExists) {
                req.flash('error', 'Time slot is not there');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const finalData = await timeSlots.findByIdAndDelete(timeSlotId);
            if (!finalData) {
                req.flash('error', 'Error while deleting the time slot');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Time slot deleted successfully');
            return res.redirect('/superadmin/alltimeslots');
        } catch (error) {
            console.log('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    }
}