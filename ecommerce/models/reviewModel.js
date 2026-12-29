const { query } = require("../config/database");

const createReview = (memberId, productId, rating, reviewText) =>
  query("CALL create_review($1, $2, $3, $4)", [memberId, productId, rating, reviewText]);

const getReviews = async (memberId) => {
  const result = await query("SELECT * FROM get_reviews($1)", [memberId]);
  return result.rows;
};

const updateReview = (reviewId, memberId, rating, reviewText) =>
  query("CALL update_review($1, $2, $3, $4)", [reviewId, memberId, rating, reviewText]);

const deleteReview = (reviewId, memberId) =>
  query("CALL delete_review($1, $2)", [reviewId, memberId]);

module.exports = { createReview, getReviews, updateReview, deleteReview };
