const reviewModel = require("../models/reviewModel");
const { sendDbError } = require("../utils/dbError");

// The member ID always comes from the login token (req.user), never from the request body,
// so a member cannot pretend to be someone else.

const createReview = async (req, res) => {
  try {
    const { productId, rating, reviewText } = req.body;
    await reviewModel.createReview(req.user.id, productId, rating, reviewText);
    res.status(201).json({ success: true, message: "Review created successfully." });
  } catch (err) {
    sendDbError(res, err);
  }
};

const getMyReviews = async (req, res) => {
  try {
    const reviews = await reviewModel.getReviews(req.user.id);
    res.json({ success: true, reviews });
  } catch (err) {
    sendDbError(res, err);
  }
};

const updateReview = async (req, res) => {
  try {
    const { reviewId, rating, reviewText } = req.body;
    await reviewModel.updateReview(reviewId, req.user.id, rating, reviewText);
    res.json({ success: true, message: "Review updated successfully." });
  } catch (err) {
    sendDbError(res, err);
  }
};

const deleteReview = async (req, res) => {
  try {
    await reviewModel.deleteReview(req.body.reviewId, req.user.id);
    res.json({ success: true, message: "Review deleted successfully." });
  } catch (err) {
    sendDbError(res, err);
  }
};

module.exports = { createReview, getMyReviews, updateReview, deleteReview };
