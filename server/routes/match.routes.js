const express = require("express");
const router = express.Router();
const {
  getPotentialMatches,
  sendMatchRequest,
  acceptMatch,
  rejectMatch,
  getAcceptedMatches,
  getAllMatches,
} = require("../controllers/matchController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", protect, getPotentialMatches);
router.post("/", protect, sendMatchRequest);
router.get("/accepted", protect, getAcceptedMatches);
router.get("/all", protect, getAllMatches);
router.patch("/:id/accept", protect, acceptMatch);
router.patch("/:id/reject", protect, rejectMatch);

module.exports = router;
