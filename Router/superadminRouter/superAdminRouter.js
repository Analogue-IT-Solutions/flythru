const superAdminRouter = require('express').Router();

const superAdminController = require('../../Controller/superadminController/superadminController.js');
const bannerController = require('../../Controller/superadminController/bannerController.js');
const faqController = require('../../Controller/superadminController/faqController.js');
const contactUsController = require('../../Controller/superadminController/contactUsController.js');
const flightsController = require('../../controller/superadminController/flightsController.js');
const feedbackController = require('../../Controller/superadminController/feedbackController.js');
const timeSlotController = require('../../Controller/superadminController/timeSlotController.js');
const driverController = require('../../Controller/driverController/driverController.js');
const bookingController = require('../../Controller/bookingController/bookingController.js');

superAdminRouter.get('/superadmindashboard', superAdminController.superAdminDashboard);

//payment
superAdminRouter.get('/payment', driverController.allPayments);

//boookings
superAdminRouter.get('/allbookings', bookingController.allBookings);
superAdminRouter.get('/singlebooking/:id', bookingController.singlebooking);
superAdminRouter.post('/assign-driver', bookingController.assignDriver);
superAdminRouter.get('/available-drivers', bookingController.availableDriver);
superAdminRouter.post('/assignDriverToBooking/:id', bookingController.allocatingDriver);


//drivers
superAdminRouter.get('/alldrivers', driverController.allDrivers);
superAdminRouter.post('/addDriver', driverController.addDrivers);
superAdminRouter.post('/updatedriver/:id', driverController.udpateDrivers);
superAdminRouter.get('/deletedriver/:id', driverController.deleteDriver);

//driver terms& conditions
superAdminRouter.get('/notifications', driverController.allNotifications);
superAdminRouter.post('/updatenotifications/:id', driverController.udpateNotifications);

//users
superAdminRouter.get('/allUsers', superAdminController.allUsers);
superAdminRouter.get('/singleuser/:id', superAdminController.singleUser);
superAdminRouter.post('/updateuser/:id', superAdminController.updateUser);

//branches
superAdminRouter.get('/allBanners', bannerController.allBanners);
superAdminRouter.post('/addbanners', bannerController.addBanners);
superAdminRouter.post('/updatebanner/:id', bannerController.updateBanners);
superAdminRouter.get('/deletebanner/:id', bannerController.deleteBanners);

//services
superAdminRouter.get('/singleService', bannerController.singleService);
superAdminRouter.post('/updateServices/:id', bannerController.updateServices);

//settings
superAdminRouter.get('/settings', bannerController.allSettings);
superAdminRouter.post('/udpatesettings/:id', bannerController.udpateSettings);

//faq's
superAdminRouter.get('/allfaqs', faqController.SingleFaqs);
superAdminRouter.post('/addfaqs', faqController.addFaqs);
superAdminRouter.post('/updatefaqs/:id', faqController.udpateFaqs);
superAdminRouter.get('/deletefaqs/:id', faqController.deleteFaqs);

//contact us
superAdminRouter.get('/contactus', contactUsController.allContactUs);
superAdminRouter.post('/udpatecontactus/:id', contactUsController.updateContactUs);

//flights
superAdminRouter.get('/allflights', flightsController.allFlights);
superAdminRouter.post('/addflights', flightsController.addFlights);
superAdminRouter.post('/updateflight/:id', flightsController.udpateFlights);
superAdminRouter.get('/deleteflights/:id', flightsController.deleteFlights);

//feedback
superAdminRouter.get('/allFeedBacks', feedbackController.allFeedBacks);

//timeslots
superAdminRouter.get('/alltimeslots', timeSlotController.allTimeSlots);
superAdminRouter.post('/addtime', timeSlotController.addTimeSlots);
superAdminRouter.get('/deletetime/:id', timeSlotController.deleteTimeSlot);

module.exports = superAdminRouter;