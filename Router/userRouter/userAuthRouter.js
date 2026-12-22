const userAuthRouter = require('express').Router();

const { isValidToken } = require('../../middleWares/authMiddleWare.js');

const userAuthController = require('../../Controller/userController/userAuthController.js');
const baggageController = require('../../Controller/userController/baggageController.js');

userAuthRouter.post('/register', userAuthController.userRegister);

//user delete account
userAuthRouter.post('/deleteaccount', isValidToken, userAuthController.deleteAccount);

userAuthRouter.post('/verifyotp', isValidToken, userAuthController.userVerifyOtp);
userAuthRouter.post('/resendotp', isValidToken, userAuthController.resendOtp);
userAuthRouter.post('/login', userAuthController.userLogin);

userAuthRouter.post('/feedback', isValidToken, userAuthController.feedBack);
userAuthRouter.get('/alladdress', userAuthController.allAddress);
//all addresses
userAuthRouter.get('/alladdresses', isValidToken, userAuthController.allAddresses);
userAuthRouter.post('/address', isValidToken, userAuthController.addAddress);
userAuthRouter.post('/deleteaddress', isValidToken, userAuthController.deleteAddress);
userAuthRouter.post('/baggagedetails/:id',  baggageController.addBaggage);
userAuthRouter.get('/timeslots',  baggageController.allTimeSlots);

userAuthRouter.get('/getprofile', isValidToken, userAuthController.getProfile)
userAuthRouter.post('/editprofile', isValidToken, userAuthController.editProfile);

module.exports = userAuthRouter;