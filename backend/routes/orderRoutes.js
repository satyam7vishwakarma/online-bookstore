const express = require("express");
const router = express.Router();

const { isAuth } = require("../middleware/authMiddleware");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Book = require("../models/Book");
const Address = require("../models/Address");

const PDFDocument = require("pdfkit");

/* =========================================
   🛍 CHECKOUT PAGE
========================================= */
router.get("/checkout", isAuth, async (req, res) => {
  try {

    const cart = await Cart.findOne({ user: req.user.id })
      .populate("items.book");

    if (!cart || cart.items.length === 0) {
      return res.redirect("/cart");
    }

    let subtotal = 0;

    cart.items.forEach(item => {
      if (item.book) {
        subtotal += item.book.price * item.quantity;
      }
    });

    const delivery = subtotal > 1000 ? 0 : 50;
    const total = subtotal + delivery;

    res.render("checkout", {
      subtotal,
      delivery,
      total
    });

  } catch (err) {
    console.log("CHECKOUT ERROR:", err.message);
    res.redirect("/cart");
  }
});


/* =========================================
   📍 REVERSE GEOCODE (NO CORS)
========================================= */

/* =========================================
   📍 REVERSE GEOCODE - UPDATED
========================================= */

router.post("/reverse-geocode", isAuth, async (req, res) => {
  try {

    const { lat, lng } = req.body;

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location coordinates"
      });
    }

    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=en`;

    const response = await fetch(url, {
      headers: {
        "User-Agent": "OnlineBookstore/1.0 (https://online-bookstore-h4v8.onrender.com)",
        "Accept": "application/json"
      },
      signal: AbortSignal.timeout(15000)
    });

    console.log("GEOCODING STATUS:", response.status);

    if (!response.ok) {
      throw new Error(
        `Location API error: ${response.status}`
      );
    }

    const data = await response.json();

    if (data.error || !data.address) {
      return res.status(404).json({
        success: false,
        message: "Address not found"
      });
    }

    const addr = data.address;

    return res.json({
      success: true,

      address: data.display_name || "",

      city:
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.suburb ||
        addr.county ||
        "",

      state: addr.state || "",

      pincode: addr.postcode || ""
    });

  } catch (err) {

    console.error("REVERSE GEOCODE ERROR:", err.message);

    return res.status(502).json({
      success: false,
      message: "Unable to fetch address. Please try again."
    });

  }
});



/* =========================================
   💳 PLACE ORDER
========================================= */
router.post("/place-order", isAuth, async (req, res) => {
  try {

    const {
      fullName,
      email,
      phone,
      addressLine,
      city,
      state,
      pincode
    } = req.body;

    if (!fullName || !email || !phone || !addressLine || !city || !state || !pincode) {
      return res.status(400).json({
        success: false,
        message: "Shipping address required"
      });
    }

    const cart = await Cart.findOne({ user: req.user.id })
      .populate("items.book");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart empty"
      });
    }

    let subtotal = 0;
    const orderItems = [];

    for (let item of cart.items) {

      if (!item.book) continue;

      const book = await Book.findById(item.book._id);

      if (!book || book.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `${item.book.title} out of stock`
        });
      }

      subtotal += book.price * item.quantity;

      book.stock -= item.quantity;
      await book.save();

      orderItems.push({
        book: book._id,
        title: book.title,
        price: book.price,
        quantity: item.quantity,
        image: book.image
      });
    }

    const delivery = subtotal > 1000 ? 0 : 50;
    const total = subtotal + delivery;

    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      shippingAddress: {
        fullName,
        email,
        phone,
        addressLine,
        city,
        state,
        pincode
      },
      subtotal,
      delivery,
      total,
      paymentMethod: "UPI",
      paymentStatus: "Paid",
      status: "Placed"
    });

    await Cart.deleteOne({ user: req.user.id });

    res.json({ success: true, orderId: order._id });

  } catch (err) {
    console.log("ORDER ERROR:", err.message);
    res.status(500).json({ success: false });
  }
});


/* =========================================
   📦 AUTO STATUS CALCULATION
========================================= */
function calculateOrderStatus(order) {

  const now = new Date();
  const created = new Date(order.createdAt);

  const diffMinutes = (now - created) / (1000 * 60);
  const diffHours = diffMinutes / 60;

  if (diffMinutes < 30) return "Placed";
  if (diffMinutes >= 30 && diffHours < 3) return "Shipped";
  if (diffHours >= 3 && diffHours < 5) return "Out for Delivery";
  if (diffHours >= 5) return "Delivered";

  return "Placed";
}


/* =========================================
   📦 MY ORDERS
========================================= */
router.get("/my-orders", isAuth, async (req, res) => {
  try {

    let orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 });

    for (let order of orders) {

      if (order.status !== "Cancelled") {

        const newStatus = calculateOrderStatus(order);

        if (order.status !== newStatus) {

          order.status = newStatus;

          if (newStatus === "Delivered") {
            order.deliveredAt = new Date();
          }

          await order.save();
        }
      }
    }

    res.render("myOrders", { orders });

  } catch (err) {
    console.log("MY ORDERS ERROR:", err.message);
    res.redirect("/");
  }
});


/* =========================================
   ❌ CANCEL ORDER
========================================= */
router.post("/cancel/:id", isAuth, async (req, res) => {

  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!order) return res.redirect("/order/my-orders");

  if (order.status !== "Placed") {
    return res.redirect("/order/my-orders");
  }

  order.status = "Cancelled";
  order.cancelledAt = new Date();
  order.cancellationReason = "Cancelled by user";

  await order.save();
  res.redirect("/order/my-orders");
});


/* =========================================
   🔁 RETURN ORDER
========================================= */
router.post("/return/:id", isAuth, async (req, res) => {

  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!order) return res.redirect("/order/my-orders");

  if (order.status !== "Delivered") {
    return res.redirect("/order/my-orders");
  }

  const diffDays =
    (new Date() - order.deliveredAt) / (1000 * 60 * 60 * 24);

  if (diffDays > 3) {
    return res.redirect("/order/my-orders");
  }

  order.returnStatus = "Requested";
  order.returnRequestedAt = new Date();

  await order.save();
  res.redirect("/order/my-orders");
});


/* =========================================
   🎉 SUCCESS PAGE
========================================= */
router.get("/success", isAuth, (req, res) => {
  res.render("success");
});

/* ========================================= 
    📍 TRACK ORDER
========================================= */
router.get("/track/:id", isAuth, async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!order) return res.redirect("/order/my-orders");

  res.render("trackOrder", { order });
});


/* =========================================
   📥 DOWNLOAD INVOICE
========================================= */
router.get("/invoice/:id", isAuth, async (req, res) => {

  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!order) return res.status(404).send("Order not found");

  const doc = new PDFDocument();

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=invoice-${order.orderId}.pdf`
  );

  doc.pipe(res);

  doc.fontSize(20).text("Online BookStore Invoice", { align: "center" });
  doc.moveDown();

  doc.fontSize(14).text(`Order ID: ${order.orderId}`);
  doc.text(`Status: ${order.status}`);
  doc.text(`Total Amount: ₹ ${order.total}`);
  doc.moveDown();

  doc.text("Items:");
  doc.moveDown();

  order.items.forEach(item => {
    doc.text(`${item.title} - ₹${item.price} x ${item.quantity}`);
  });

  doc.end();
});

module.exports = router;