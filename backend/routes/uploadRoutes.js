const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const auth    = require("../middleware/auth");
const { uploadExcel } = require("../controllers/uploadController");

// Store file in memory (buffer), not disk
const upload = multer({ storage: multer.memoryStorage() });
router.post("/excel", auth, upload.single("file"), uploadExcel);
module.exports = router;