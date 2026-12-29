const { query } = require("../config/database");

// parentCommentId is null for a top-level comment
const createComment = (reviewId, memberId, commentText, parentCommentId) =>
  query("CALL create_comment($1, $2, $3, $4)", [reviewId, memberId, commentText, parentCommentId]);

const getComments = async (reviewId) => {
  const result = await query("SELECT * FROM get_comments($1)", [reviewId]);
  return result.rows;
};

const deleteComment = (commentId, memberId) =>
  query("CALL delete_comment($1, $2)", [commentId, memberId]);

module.exports = { createComment, getComments, deleteComment };
