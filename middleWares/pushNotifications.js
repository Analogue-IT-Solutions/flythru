const fireBaseAdmin = require('firebase-admin');

const notifications = require('../models/notificationSchema.js');

const serviceAccount = require('../pushNotifications/notificationtest1-app-firebase-adminsdk-9lzja-5ef9d6153f (1).json')

fireBaseAdmin.initializeApp({
    credential: fireBaseAdmin.credential.cert(serviceAccount),
});

exports.sendPushNotification = async (userId, token, title, body, data) => {
    const message = { notification: { userId, title, body }, data, token };
    try {
        const response = await fireBaseAdmin.messaging().send(message);
        await notifications.create({ token, title, body, data, userId })
        // return res.status(200).json({ response })
    } catch (error) {
        console.error("Error sending notification:", error);
    }
}