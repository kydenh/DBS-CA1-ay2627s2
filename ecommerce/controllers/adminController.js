const adminModel = require("../models/adminModel");
const { sendDbError } = require("../utils/dbError");

const getSalesOrderSummary = async (req, res) => {
  try {
    const { startDate, endDate, productType, gender, status, minAge, maxAge } = req.query;
    const groupBy = req.query.groupBy || "none";
    const sortBy = req.query.sortBy || "order_date";
    const filters = {
      startDate: startDate || null,
      endDate: endDate || null,
      productType: productType || null,
      gender: gender || null,
      status: status || null,
      minAge: minAge || null,
      maxAge: maxAge || null,
    };

    const rows = await adminModel.getSaleOrderSummary(groupBy, sortBy, filters);
    // Same filters, grouped into one row, for the four cards at the top
    const [totals] = await adminModel.getSaleOrderSummary("overall", sortBy, filters);

    res.json({ success: true, rows, totals: totals || null });
  } catch (err) {
    sendDbError(res, err);
  }
};

module.exports = { getSalesOrderSummary };
