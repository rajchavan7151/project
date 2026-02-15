const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes       = require("./routes/authRoutes");
const componentRoutes  = require("./routes/componentRoutes");
const productionRoutes = require("./routes/productionRoutes");
const uploadRoutes     = require("./routes/uploadRoutes");

const app = express();

// ✅ Allow frontend on port 3000 to talk to backend on port 5000
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());

// Routes
app.use("/api/auth",       authRoutes);
app.use("/api/components", componentRoutes);
app.use("/api/production", productionRoutes);
app.use("/api/upload",     uploadRoutes);

// Health check
app.get("/", (req, res) => res.send("Inventory Backend Running 🚀"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));