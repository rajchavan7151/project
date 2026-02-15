const express = require("express");
const router  = express.Router();
const auth    = require("../middleware/auth");
const {
  getAllPCBs, getBOM, produce
} = require("../controllers/productionController");

router.get("/pcbs",          auth, getAllPCBs);
router.get("/pcbs/:id/bom",  auth, getBOM);
router.post("/produce",      auth, produce);
module.exports = router;