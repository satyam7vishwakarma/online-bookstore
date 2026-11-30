const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema({
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Book",
    required: true
  },

  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  }
});


const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // One cart per user
      index: true
    },

    items: [cartItemSchema]
  },
  { timestamps: true }
);


/* =========================================
   🧮 VIRTUAL TOTAL PRICE
========================================= */
cartSchema.virtual("totalPrice").get(function () {

  if (!this.items || this.items.length === 0) return 0;

  return this.items.reduce((total, item) => {
    if (item.book && item.book.price) {
      return total + item.book.price * item.quantity;
    }
    return total;
  }, 0);

});


/* =========================================
   🔁 REMOVE DUPLICATE BOOKS (MERGE QUANTITY)
========================================= */
cartSchema.pre("save", function (next) {

  const uniqueItems = [];

  this.items.forEach(item => {

    const existing = uniqueItems.find(
      i => i.book.toString() === item.book.toString()
    );

    if (existing) {
      existing.quantity += item.quantity;
    } else {
      uniqueItems.push(item);
    }

  });

  this.items = uniqueItems;
  next();
});


module.exports = mongoose.model("Cart", cartSchema);