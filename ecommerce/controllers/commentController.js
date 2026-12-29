const commentModel = require("../models/commentModel");
const { sendDbError } = require("../utils/dbError");

// The member ID always comes from the login token (req.user), never from the request body.

const createComment = async (req, res) => {
  try {
    const { reviewId, commentText, parentCommentId } = req.body;
    await commentModel.createComment(reviewId, req.user.id, commentText, parentCommentId);
    res.status(201).json({ success: true, message: "Comment added successfully." });
  } catch (err) {
    sendDbError(res, err);
  }
};

const getComments = async (req, res) => {
  try {
    const comments = await commentModel.getComments(req.params.reviewId);
    res.json({ success: true, comments });
  } catch (err) {
    sendDbError(res, err);
  }
};

const deleteComment = async (req, res) => {
  try {
    await commentModel.deleteComment(req.body.commentId, req.user.id);
    res.json({ success: true, message: "Comment deleted successfully." });
  } catch (err) {
    sendDbError(res, err);
  }
};

module.exports = { createComment, getComments, deleteComment };
