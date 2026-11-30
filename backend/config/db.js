
const mongoose = require("mongoose");

const connectDB = async () => {
    try {

        // Check MongoDB connection string
        if (!process.env.MONGO_URI) {
            throw new Error(
                "MONGO_URI is not defined in environment variables"
            );
        }

        // Configure Mongoose
        mongoose.set("strictQuery", true);

        // Connect MongoDB
        const conn = await mongoose.connect(
            process.env.MONGO_URI,
            {
                serverSelectionTimeoutMS: 10000
            }
        );

        console.log("--------------------------------");
        console.log("✅ MongoDB Connected Successfully");
        console.log(`🌍 Host: ${conn.connection.host}`);
        console.log(`📂 Database: ${conn.connection.name}`);
        console.log("--------------------------------");

        return conn;

    } catch (error) {

        console.error("--------------------------------");
        console.error("❌ MongoDB Connection Failed");
        console.error(error.message);
        console.error("--------------------------------");

        // Pass error to server.js
        throw error;
    }
};

// Export function
module.exports = connectDB;
