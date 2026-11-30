const express = require("express");
const Book = require("../models/Book");
const Order = require("../models/Order");
const User = require("../models/User");
const { isAuth, isAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

/* =================================================
   📊 ADMIN DASHBOARD
================================================= */
router.get("/dashboard", isAuth, isAdmin, async (req, res) => {

  try {

    /* =========================
       📅 CURRENT YEAR RANGE
    ========================= */
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1);
    const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59);

    /* =========================
       📊 BASIC COUNTS
    ========================= */
    const [totalBooks, totalOrders, totalUsers] = await Promise.all([
      Book.countDocuments(),
      Order.countDocuments({ status: "Paid" }),
      User.countDocuments()
    ]);

    /* =========================
       💰 TOTAL REVENUE
    ========================= */
    const revenueData = await Order.aggregate([
      { $match: { status: "Paid" } },
      { $group: { _id: null, total: { $sum: "$total" } } }
    ]);

    const totalRevenue =
      revenueData.length > 0 ? revenueData[0].total : 0;

    /* =========================
       📅 MONTHLY SALES (YEAR)
    ========================= */
    const monthlySalesRaw = await Order.aggregate([
      {
        $match: {
          status: "Paid",
          createdAt: { $gte: startOfYear, $lte: endOfYear }
        }
      },
      {
        $group: {
          _id: { month: { $month: "$createdAt" } },
          total: { $sum: "$total" }
        }
      },
      { $sort: { "_id.month": 1 } }
    ]);

    /* =========================
       📊 FORMAT FOR CHART
    ========================= */
    const monthNames = [
      "Jan","Feb","Mar","Apr","May","Jun",
      "Jul","Aug","Sep","Oct","Nov","Dec"
    ];

    const salesData = {};

    monthNames.forEach((month, index) => {
      const found = monthlySalesRaw.find(
        item => item._id.month === index + 1
      );
      salesData[month] = found ? found.total : 0;
    });

    /* =========================
       🛒 RECENT ORDERS
    ========================= */
    const recentOrders = await Order.find({ status: "Paid" })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(5);

    /* =========================
       ⚠ LOW STOCK BOOKS
    ========================= */
    const lowStockBooks = await Book.find({ stock: { $lt: 5 } })
      .sort({ stock: 1 })
      .limit(5);

    /* =========================
       🎯 RENDER
    ========================= */
    res.render("dashboard", {
      totalBooks,
      totalOrders,
      totalUsers,
      totalRevenue,
      salesData,
      recentOrders,
      lowStockBooks
    });

  } catch (err) {

    console.error("🔥 ADMIN DASHBOARD ERROR:", err);

    res.status(500).render("error", {
      message: "Dashboard failed to load"
    });

  }

});

module.exports = router;