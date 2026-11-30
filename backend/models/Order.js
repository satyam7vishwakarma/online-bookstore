const mongoose = require("mongoose");
const crypto = require("crypto");

/* =========================================
   📦 ORDER ITEM SNAPSHOT
========================================= */
const orderItemSchema = new mongoose.Schema({
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Book"
  },
  title: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  image: {
    type: String,
    default: ""
  }
}, { _id: false });


/* =========================================
   📍 SHIPPING ADDRESS SNAPSHOT
========================================= */
const addressSchema = new mongoose.Schema({
  fullName: String,
  email: String,
  phone: String,
  addressLine: String,
  city: String,
  state: String,
  pincode: String
}, { _id: false });


/* =========================================
   🧾 MAIN ORDER SCHEMA
========================================= */
const orderSchema = new mongoose.Schema({

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  orderId: {
    type: String,
    unique: true
  },

  items: {
    type: [orderItemSchema],
    required: true
  },

  shippingAddress: {
    type: addressSchema,
    required: true
  },

  subtotal: {
    type: Number,
    required: true,
    min: 0
  },

  delivery: {
    type: Number,
    required: true,
    min: 0
  },

  total: {
    type: Number,
    required: true,
    min: 0
  },

  paymentId: {
    type: String,
    default: ""
  },

  paymentMethod: {
    type: String,
    enum: ["UPI", "Card", "COD", "Razorpay"],
    default: "UPI"
  },

  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Failed", "Refunded"],
    default: "Paid"
  },

  /* ================= ORDER TRACKING ================= */

  status: {
    type: String,
    enum: [
      "Placed",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled"
    ],
    default: "Placed"
  },

  deliveredAt: Date,
  cancelledAt: Date,
  cancellationReason: {
    type: String,
    default: ""
  },

  /* ================= RETURN SYSTEM ================= */

  returnStatus: {
    type: String,
    enum: ["None", "Requested", "Approved", "Rejected"],
    default: "None"
  },

  returnRequestedAt: Date,
  returnApprovedAt: Date,
  returnRejectedAt: Date,

  /* ================= TIMELINE SUPPORT ================= */

  timeline: [{
    status: String,
    date: Date
  }]

}, { timestamps: true });


/* =========================================
   🔐 AUTO GENERATE UNIQUE ORDER ID
========================================= */
orderSchema.pre("save", function (next) {

  if (!this.orderId) {
    this.orderId =
      "ORD-" +
      crypto.randomBytes(4)
        .toString("hex")
        .toUpperCase();
  }

  // First timeline entry
  if (this.isNew) {
    this.timeline.push({
      status: "Placed",
      date: new Date()
    });
  }

  next();
});


/* =========================================
   🚚 AUTO UPDATE TIMELINE ON STATUS CHANGE
========================================= */
orderSchema.pre("findOneAndUpdate", function (next) {

  const update = this.getUpdate();

  if (update.status) {

    if (update.status === "Delivered") {
      update.deliveredAt = new Date();
    }

    if (update.status === "Cancelled") {
      update.cancelledAt = new Date();
    }

    update.$push = {
      timeline: {
        status: update.status,
        date: new Date()
      }
    };
  }

  next();
});


/* =========================================
   📊 CLEAN INDEXES (NO DUPLICATE)
========================================= */
orderSchema.index({ createdAt: -1 });
orderSchema.index({ user: 1 });


module.exports = mongoose.model("Order", orderSchema);