const express = require("express");
const router = express.Router();

const Cart = require("../models/Cart");
const Book = require("../models/Book");
const { isAuth } = require("../middleware/authMiddleware");

/* =========================================
   🧮 HELPER: CALCULATE CART COUNT
========================================= */
const getCartCount = (cart) => {
  return cart.items.reduce((total, item) => total + item.quantity, 0);
};

/* =================================================
   🛒 ADD TO CART
================================================= */
router.post("/add/:id", isAuth, async (req, res) => {
  try {

    const book = await Book.findById(req.params.id);
    if (!book || book.stock <= 0) {
      return res.json({ success: false, message: "Out of stock" });
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      item => item.book.toString() === book._id.toString()
    );

    if (existingItem) {

      if (existingItem.quantity >= book.stock) {
        return res.json({
          success: false,
          message: "Stock limit reached"
        });
      }

      existingItem.quantity += 1;

    } else {

      cart.items.push({
        book: book._id,
        quantity: 1
      });

    }

    await cart.save();

    return res.json({
      success: true,
      cartCount: getCartCount(cart)
    });

  } catch (err) {
    console.log("ADD CART ERROR:", err.message);
    return res.json({ success: false });
  }
});


/* =================================================
   🛒 VIEW CART
================================================= */
router.get("/", isAuth, async (req, res) => {
  try {

    const cart = await Cart.findOne({ user: req.user._id })
      .populate("items.book");

    if (!cart) {
      return res.render("cart", {
        cart: { items: [] }
      });
    }

    // Remove invalid books automatically
    cart.items = cart.items.filter(item => item.book);
    await cart.save();

    res.render("cart", { cart });

  } catch (err) {
    console.log("CART VIEW ERROR:", err.message);
    res.redirect("/");
  }
});


/* =================================================
   ❌ REMOVE FROM CART
================================================= */
router.post("/remove/:id", isAuth, async (req, res) => {
  try {

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.json({ success: false });

    cart.items = cart.items.filter(
      item => item.book.toString() !== req.params.id
    );

    await cart.save();

    return res.json({
      success: true,
      cartCount: getCartCount(cart)
    });

  } catch (err) {
    console.log("REMOVE ERROR:", err.message);
    return res.json({ success: false });
  }
});


/* =================================================
   🔄 UPDATE QUANTITY
================================================= */
router.post("/update/:id", isAuth, async (req, res) => {
  try {

    const { action } = req.body;

    const cart = await Cart.findOne({ user: req.user._id })
      .populate("items.book");

    if (!cart) return res.json({ success: false });

    const item = cart.items.find(
      i => i.book._id.toString() === req.params.id
    );

    if (!item) return res.json({ success: false });

    if (action === "increase") {

      if (item.quantity >= item.book.stock) {
        return res.json({ success: false });
      }

      item.quantity += 1;

    } else if (action === "decrease") {

      if (item.quantity > 1) {
        item.quantity -= 1;
      } else {
        cart.items = cart.items.filter(
          i => i.book._id.toString() !== req.params.id
        );
      }
    }

    await cart.save();

    const updatedItem = cart.items.find(
      i => i.book._id.toString() === req.params.id
    );

    const itemTotal = updatedItem
      ? updatedItem.book.price * updatedItem.quantity
      : 0;

    return res.json({
      success: true,
      quantity: updatedItem ? updatedItem.quantity : 0,
      itemTotal,
      cartCount: getCartCount(cart)
    });

  } catch (err) {
    console.log("UPDATE ERROR:", err.message);
    return res.json({ success: false });
  }
});

module.exports = router;