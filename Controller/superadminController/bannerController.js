const mongoose = require('mongoose');
const banners = require('../../models/bannerSchema.js');
const { handleFileUpload, deleteFile } = require('../../middleWares/authMiddleWare.js');
const services = require('../../models/serviceSchema.js');
const settings = require('../../models/settingSchema.js');

module.exports = {
    allBanners: async (req, res) => {
        try {
            // await driverTermsAndConditions.create({ drivertermsandcondition: 'text', driverprivacypolicy: 'text' });
            const allBanners = await banners.find().sort({ createdAt: -1 });
            return res.render('allBanners', {
                allBanners: allBanners,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    addBanners: async (req, res) => {
        try {
            const { link } = req.body;
            const bannerPicture = req.files ? req.files.bannerPicture : null;
            if (!link || !bannerPicture) {
                req.flash('error', 'Field are required');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const bannerPicturePath = await handleFileUpload(bannerPicture, 'bannerPictures');
            const newBanner = await banners.create({ link: link, bannerPicture: bannerPicturePath });
            if (!newBanner) {
                req.flash('error', 'Error while uploading post')
                 return res.redirect('/superadmin/superadmindashboard')
            }
            req.flash('success', 'Banner added successfully');
            return res.redirect('/superadmin/allBanners')
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    updateBanners: async (req, res) => {
        try {
            const bannerId = req.params.id;
            const { link } = req.body;
            const bannerPicture = req.files ? req.files.bannerPicture : null;
            if (!bannerId) {
                req.flash('error', 'Invalid banner Id');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const bannerExists = await banners.findById(bannerId);
            if (!bannerExists) {
                req.flash('error', 'Banner not found');
                return res.redirect('/superadmin/superadmindashboard');
            }
            bannerExists.link = link || bannerExists.link;
            if (bannerPicture) {
                if (bannerExists.bannerPicture) {
                    await deleteFile(bannerExists.bannerPicture);
                    const bannerPicturePath = await handleFileUpload(bannerPicture, 'bannerPictures');
                    bannerExists.bannerPicture = bannerPicturePath;
                }
            }
            await bannerExists.save();
            req.flash('success', 'Banner updated successfully');
            return res.redirect('/superadmin/allbanners');
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    deleteBanners: async (req, res) => {
        try {
            const bannerId = req.params.id;
            const bannerExists = await banners.findById(bannerId);
            if (!bannerExists) {
                req.flash('error', 'Invalid Banner details')
                 return res.redirect('/superadmin/superadmindashboard')
            }
            if (bannerExists.bannerPicture) {
                await deleteFile(bannerExists.bannerPicture)
            }
            const finalData = await banners.findByIdAndDelete(bannerId);
            if (!finalData) {
                req.flash('error', 'Error while deleting the banner')
                 return res.redirect('/superadmin/superadmindashboard')
            }
            req.flash('success', 'Banner deleted successfully')
            return res.redirect('/superadmin/allbanners')
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    singleService: async (req, res) => {
        try {
            const allServices = await services.findOne().sort({ createdAt: -1 });
            // console.log(allServices._id)
            return res.render('services', {
                allServices: allServices,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    updateServices: async (req, res) => {
        try {
            const serviceId = req.params.id;
            const serviceExists = await services.findById(serviceId);
            if (!serviceExists) {
                req.flash('error', 'Services not found');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const { title, description, dropoffTitle, dropoffDescription } = req.body;
            let updateFields = {
                description: description || serviceExists.description,
                title: title || serviceExists.title,
                dropoffTitle: dropoffTitle || serviceExists.dropoffTitle,
                dropoffDescription: dropoffDescription || serviceExists.dropoffDescription
            }
            const updateServices = await services.findByIdAndUpdate(serviceId, updateFields, { new: true });
            if (!updateServices) {
                req.flash('error', 'Error while updating services');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Service updated successfully');
            return res.redirect('/superadmin/singleService');
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    allSettings: async (req, res) => {
        try {
            const allSettings = await settings.findOne().sort({ createdAt: -1 });
            // console.log(allSettings)
            return res.render('settings', {
                allSettings: allSettings,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    },
    udpateSettings: async (req, res) => {
        try {
            const settingsId = req.params.id;
            const settingExists = await settings.findById(settingsId);
            if (!settingExists) {
                req.flash('error', 'Settings not found');
                return res.redirect('/superadmin/superadmindashboard');
            }
            const { baggagePrice, termsAndCondition, privacyPolicy, minimumTime, cancellationPolicy, deleteaccount, refundPolicy } = req.body;
            let updateFields = {
                baggagePrice: baggagePrice || settingExists.baggagePrice,
                termsAndCondition: termsAndCondition || settingExists.termsAndCondition,
                privacyPolicy: privacyPolicy || settingExists.privacyPolicy,
                cancellationPolicy: cancellationPolicy || settingExists.cancellationPolicy,
                refundPolicy: refundPolicy || settingExists.refundPolicy,
                deleteaccount: deleteaccount || settingExists.deleteaccount,
                minimumTime: minimumTime || settingExists.minimumTime,
            }
            const udpateSettings = await settings.findByIdAndUpdate(settingsId, updateFields, { new: true });
            if (!udpateSettings) {
                req.flash('error', 'Error while updating settings');
                return res.redirect('/superadmin/superadmindashboard');
            }
            req.flash('success', 'Settings updated successfully');
            return res.redirect('/superadmin/settings');
        } catch (error) {
            console.log('error',error)
            req.flash('error', error);
            return res.redirect('/superadmin/superadmindashboard');
        }
    }
}