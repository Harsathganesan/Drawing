const mongoose = require('mongoose');
const dns = require('dns');

// Prefer IPv4 and use reliable public DNS for MongoDB Atlas SRV resolution
try {
  if (typeof dns.setDefaultResultOrder === 'function') {
    dns.setDefaultResultOrder('ipv4first');
  }
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Ignore if not supported in restricted environment
}

// Cache the connection globally to avoid creating multiple connections in Vercel
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI is not defined in environment variables!');
    throw new Error('MONGODB_URI missing. Please add it to your environment variables.');
  }

  try {
    if (!cached.promise) {
      const opts = {
        bufferCommands: false, // For serverless
        maxPoolSize: 10,       // Keep pool small for serverless
        family: 4,             // Force IPv4 (fixes NAT64 / 64:ff9b:: ETIMEDOUT on Windows/ISPs)
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000
      };

      cached.promise = mongoose.connect(uri, opts).then((mongooseInstance) => {
        console.log(`✅ MongoDB Connected: ${mongooseInstance.connection.host}`);
        return mongooseInstance;
      });
    }
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    if (error.message.includes('ETIMEDOUT')) {
      console.error('💡 Hint: Check MongoDB Atlas -> Network Access (add your IP or 0.0.0.0/0) and ensure port 27017 is not blocked by your Wi-Fi/hotspot/firewall.');
    }
    cached.promise = null; // Reset promise so it retries on next request
    cached.conn = null;
    throw error;
  }
};

module.exports = connectDB;