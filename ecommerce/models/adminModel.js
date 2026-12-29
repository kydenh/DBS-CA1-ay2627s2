const { query } = require("../config/database");

// Filters that are not set must be null: the function then ignores them
const getSaleOrderSummary = async (groupBy, sortBy, filters) => {
  const result = await query(
    "SELECT * FROM get_sale_order_summary($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [
      groupBy,
      sortBy,
      filters.startDate,
      filters.endDate,
      filters.productType,
      filters.gender,
      filters.status,
      filters.minAge,
      filters.maxAge,
    ]
  );
  return result.rows;
};

module.exports = { getSaleOrderSummary };
