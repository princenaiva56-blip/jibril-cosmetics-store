const cookieParser = require("cookie-parser");
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");


const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    "https://jibril-cosmetics-store.netlify.app"
];

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json());

app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.json({ message: "Cosmetics Store API is running" });
});



//Register product route
const productRoutes = require("./routes/productRoutes");
app.use("/api/products", productRoutes);

//Register Category route
const categoryRoutes = require("./routes/categoryRoutes");
app.use("/api/categories", categoryRoutes);

//Register order route
const orderRoutes = require("./routes/orderRoutes");
app.use("/api/orders", orderRoutes);

// Register Payment Routes
const paymentRoutes = require("./routes/paymentRoutes");
app.use("/api/payments", paymentRoutes);

const PORT = process.env.PORT || 5001;

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// database testing
app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      message: "Database connected successfully",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

//Register Admin Routes
const adminAuthRoutes = require("./routes/adminAuthRoutes");
app.use("/api/admin/auth", adminAuthRoutes);


//Register Admin Dashboard Routes
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
app.use("/api/admin", adminDashboardRoutes);

//Register Admin Product Route
const adminProductRoutes = require("./routes/adminProductRoutes");
app.use("/api/admin/products", adminProductRoutes);

//Register Admin Order Routes
const adminOrderRoutes = require("./routes/adminOrderRoutes");
app.use("/api/admin/orders", adminOrderRoutes);

//Register Admin Payment Routes
const adminPaymentRoutes = require("./routes/adminPaymentRoutes");
app.use("/api/admin/payments", adminPaymentRoutes);


console.log("Server listening:", server.listening);