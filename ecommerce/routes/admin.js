const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { verifyToken, verifyAdmin } = require("../middleware/auth");

// verifyToken: must be logged in. verifyAdmin: must have the admin role.
router.get("/dashboard/salesOrderSummary", verifyToken, verifyAdmin, adminController.getSalesOrderSummary);

module.exports = router;
