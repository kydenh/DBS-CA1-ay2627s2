// PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
const RAISE_EXCEPTION = "P0001"; // our own RAISE EXCEPTION messages
const INVALID_INPUT = ["22P02", "22003", "22007", "22008"]; // e.g. text sent where a number is expected

// Sends the message raised by the stored procedure back to the page
const sendDbError = (res, err) => {
  if (err.code === RAISE_EXCEPTION) {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (INVALID_INPUT.includes(err.code)) {
    return res.status(400).json({ success: false, message: "Invalid input value." });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: "Server error." });
};

module.exports = { sendDbError };
