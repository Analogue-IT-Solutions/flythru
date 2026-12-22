const userRouter = require('express').Router();

const userController = require('../../Controller/userController/userController.js');
const { isValidToken } = require('../../middleWares/authMiddleWare.js');



userRouter.get('/paymentSuccess', userController.allPaymentSuccess)

userRouter.post('/initiate-payment', userController.intitiatePayment)

userRouter.get('/allbanners', userController.allBanners);
userRouter.get('/allservices', userController.allServices);
userRouter.get('/allsettings', userController.allSettings);
userRouter.get('/allfaqs', userController.allFaqs);
userRouter.get('/allcontactus', userController.allContactUs);
userRouter.post('/allflights', userController.allFlights);
userRouter.get('/allflight', userController.allFlight);
userRouter.get('/alldrivers', userController.allDrivers);
userRouter.get('/allusers', userController.allUsers);
userRouter.get('/allbookings', userController.allBookings);
userRouter.get('/allbookingdetails/:id', userController.allBookingDetails)

userRouter.get('/allplans', userController.allFlightDetails)

module.exports = userRouter;