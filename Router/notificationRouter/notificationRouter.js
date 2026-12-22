const notificationRouter = require('express').Router();

const notificationController = require('../../Controller/notificationController/notificationController.js');
const { isValidToken } = require('../../middleWares/authMiddleWare.js');

notificationRouter.get('/sendNotification', notificationController.sendNotification);
notificationRouter.post('/userNotification', isValidToken, notificationController.userNotification);

module.exports = notificationRouter;