const express = require("express");
const {
  notifyDrivers,
  removeRideNotification,
} = require("../controllers/NotificationControllers.js");

const router = express.Router();

router.post("/notify-drivers", notifyDrivers);
router.post("/remove-ride-notification", removeRideNotification);

module.exports = router;
