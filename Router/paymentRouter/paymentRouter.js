const paymentRouter = require('express').Router();

const paymentController = require('../../Controller/paymentController/paymentController.js');

const { isValidToken } = require('../../middleWares/authMiddleWare.js');

paymentRouter.post('/createorder', paymentController.createOrder);


// paymentRouter.post('/createorder', isValidToken, paymentController.createOrder);
paymentRouter.get('/verifyOrder', paymentController.verifyOrder);
paymentRouter.post('/bipassed-verifyOrder', paymentController.BipassVerifyOrder);

paymentRouter.get('/bookings/:id', isValidToken, paymentController.bookings);
paymentRouter.get('/activebookings', isValidToken, paymentController.activeBookings);
paymentRouter.post('/cancelbooking', isValidToken, paymentController.cancelBooking);

module.exports = paymentRouter;