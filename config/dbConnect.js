const mongoose = require('mongoose');
const dotenv = require('dotenv').config();

const dbConnect = async (req, res) => {
    try {
        await mongoose.connect(process.env.MONGO_URI)
            .then(() => { console.log(`Database connected.`) })
            .catch(() => { console.log(`Database isn't connected.`) })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = dbConnect;