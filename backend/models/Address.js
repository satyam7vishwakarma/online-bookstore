const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    addressLine: {
      type: String,
      required: true,
      trim: true
    },

    city: {
      type: String,
      required: true,
      trim: true
    },

    state: {
      type: String,
      required: true,
      trim: true
    },

    pincode: {
      type: String,
      required: true,
      trim: true
    },

    latitude: {
      type: Number
    },

    longitude: {
      type: Number
    },

    isDefault: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);


/* ===========================
   🔒 Ensure Only One Default Address Per User
=========================== */

addressSchema.pre("save", async function (next) {

  if (this.isDefault) {
    await mongoose.model("Address").updateMany(
      { user: this.user },
      { $set: { isDefault: false } }
    );
  }

  next();
});


/* ===========================
   📍 Geo Index (Optional Future Use)
=========================== */

addressSchema.index({ latitude: 1, longitude: 1 });


module.exports = mongoose.model("Address", addressSchema);