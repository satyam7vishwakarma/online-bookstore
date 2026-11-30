const mongoose = require("mongoose");
const slugify = require("slugify");

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Book title is required"],
      trim: true,
      maxlength: [200, "Title too long"]
    },

    slug: {
      type: String,
      unique: true
      
    },

    author: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      index: true
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"]
    },

    stock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0
    },

    description: {
      type: String,
      default: "",
      maxlength: [2000, "Description too long"]
    },

    image: {
      type: String,
      default: "/uploads/default.png"
    },

    category: {
      type: String,
      default: "General",
      trim: true,
      index: true
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },

    numReviews: {
      type: Number,
      default: 0
    },

    isFeatured: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

/* =========================================
   🔗 GENERATE SLUG BEFORE SAVE
========================================= */
bookSchema.pre("save", function (next) {
  if (this.isModified("title")) {
    this.slug = slugify(this.title, {
      lower: true,
      strict: true
    });
  }
  next();
});

/* =========================================
   🔍 IMPROVED TEXT SEARCH INDEX
========================================= */
bookSchema.index(
  { title: "text", author: "text", category: "text" },
  {
    weights: {
      title: 5,
      author: 3,
      category: 2
    }
  }
);

/* =========================================
   📦 VIRTUAL FIELD (IN STOCK STATUS)
========================================= */
bookSchema.virtual("inStock").get(function () {
  return this.stock > 0;
});

/* =========================================
   📈 COMPOUND INDEX (ADMIN SORTING)
========================================= */
bookSchema.index({ createdAt: -1 });
bookSchema.index({ price: 1 });

module.exports = mongoose.model("Book", bookSchema);