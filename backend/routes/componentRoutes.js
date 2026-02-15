const express = require("express");
const router  = express.Router();
const auth    = require("../middleware/auth");
const {
  getAllComponents, getLowStock, getAnalytics
} = require("../controllers/componentController");

router.get("/",          auth, getAllComponents);
router.get("/low-stock", auth, getLowStock);
router.get("/analytics", auth, getAnalytics);
module.exports = router;