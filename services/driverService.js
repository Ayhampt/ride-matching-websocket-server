const { redisClient } = require("../utils/redisClient.js");

const setDriverSocket = async (driverId, socketId) => {
  try {
    await redisClient.hSet("driver_sockets", driverId, socketId);
    await redisClient.set(`socket:${socketId}`, driverId);
  } catch (error) {
    throw error;
  }
};

const getDriverSocket = async (driverId) => {
  try {
    return await redisClient.hGet("driver_sockets", driverId);
  } catch (error) {
    throw error;
  }
};

const removeDriverSocket = async (socketId) => {
  try {
    const socketKey = `socket:${socketId}`;
    const driverId = await redisClient.get(socketKey);

    if (driverId) {
      await redisClient.hDel("driver_sockets", driverId);
      await redisClient.del(socketKey);
    }
  } catch (error) {
    throw error;
  }
};

module.exports = {
  setDriverSocket,
  getDriverSocket,
  removeDriverSocket,
};
