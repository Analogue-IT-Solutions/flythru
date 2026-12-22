const driverRouter = require('express').Router();

const driverController = require('../../Controller/driverController/driverController.js');

const { driverValidToken } = require('../../middleWares/authMiddleWare.js');

driverRouter.post('/driverlogin', driverController.driverLogin);

//send notification
driverRouter.post('/sendnotifications', driverController.sendNotification);

//driver name
driverRouter.get('/drivername', driverValidToken, driverController.driverName);

//terms and condition & privacy policy
driverRouter.get('/drivertermsandcondition', driverController.driverTermsAndCondition);

//driver all orders
driverRouter.get('/allorders', driverValidToken, driverController.allOrders);
driverRouter.get('/order/:id', driverValidToken, driverController.singleOrder);
driverRouter.get('/allqrs/:id', driverValidToken, driverController.allQrs);
driverRouter.get('/completedorders/:id', driverController.completedOrders);

//driver updatestatus
driverRouter.post('/updatestatus/:id', driverController.udpateStatus);

//qr code checkin
driverRouter.post('/qrcheckin', driverValidToken, driverController.qrCheckInOut);

//qrstatus
driverRouter.get('/qrstatuscheckin/:id', driverValidToken, driverController.qrStatusCheckIn);
driverRouter.get('/qrstatuscheckout/:id', driverValidToken, driverController.qrStatusCheckOut);

module.exports = driverRouter;