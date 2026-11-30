const express = require("express");
const Book = require("../models/Book");
const { isAuth, isAdmin } = require("../middleware/authMiddleware");

const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");

const router = express.Router();

/* ==================================================
   📦 MULTER CONFIG
================================================== */

const uploadPath = path.join(__dirname, "../../frontend/public/uploads");

require("fs").mkdirSync(uploadPath, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadPath),
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/\s+/g, "");
    cb(null, Date.now() + "-" + cleanName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    ext ? cb(null, true) : cb(new Error("Only image files allowed"));
  }
});

/* ==================================================
   🏠 HOME PAGE (TEXT INDEX SEARCH + PAGINATION)
================================================== */

router.get("/", async (req, res) => {

  const search = req.query.search || "";
  const page = parseInt(req.query.page) || 1;
  const limit = 8;
  const skip = (page - 1) * limit;

  let query = {};

  if (search) {
    query = {
      $or: [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } }
      ]
    };
  }

  const books = await Book.find(query)
    .skip(skip)
    .limit(limit);

  const totalBooks = await Book.countDocuments(query);

  res.render("index", {
    books,
    search,
    currentPage: page,
    totalPages: Math.ceil(totalBooks / limit)
  });

});
/* =========================================
   📖 BOOK DETAILS
========================================= */
router.get("/book/:id", async (req, res) => {

  try {

    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(404).render("404");
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).render("404");
    }

    res.render("bookDetails", { book });

  } catch (error) {
    console.log("BOOK DETAILS ERROR:", error.message);
    res.status(500).render("error", { message: "Book not found" });
  }

});

/* ==================================================
   🛠 ADMIN PANEL
================================================== */

router.get("/admin", isAuth, isAdmin, async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 });
    res.render("admin", { books });
  } catch {
    res.redirect("/");
  }
});

/* ==================================================
   ➕ ADD BOOK
================================================== */

router.post(
  "/admin/add",
  isAuth,
  isAdmin,
  upload.single("image"),
  async (req, res) => {

    try {

      const { title, author, price, stock, description } = req.body;

      if (!title || !author || price < 0 || stock < 0) {
        return res.redirect("/admin");
      }

      const imagePath = req.file
        ? "/uploads/" + req.file.filename
        : "/uploads/default.png";

      await Book.create({
        title,
        author,
        price: Number(price),
        stock: Number(stock),
        description,
        image: imagePath
      });

      res.redirect("/admin");

    } catch (error) {
      console.log("ADD ERROR:", error.message);
      res.redirect("/admin");
    }
  }
);

/* ==================================================
   🗑 DELETE BOOK (ASYNC SAFE)
================================================== */

router.post("/admin/delete/:id", isAuth, isAdmin, async (req, res) => {
  try {

    const book = await Book.findById(req.params.id);
    if (!book) return res.redirect("/admin");

    if (book.image && !book.image.includes("default.png")) {
      const filePath = path.join(uploadPath, path.basename(book.image));
      await fs.unlink(filePath).catch(() => {});
    }

    await Book.findByIdAndDelete(req.params.id);

    res.redirect("/admin");

  } catch (error) {
    console.log("DELETE ERROR:", error.message);
    res.redirect("/admin");
  }
});

/* ==================================================
   ✏ EDIT PAGE
================================================== */

router.get("/admin/edit/:id", isAuth, isAdmin, async (req, res) => {
  try {

    const book = await Book.findById(req.params.id);
    if (!book) return res.redirect("/admin");

    res.render("editBook", { book });

  } catch {
    res.redirect("/admin");
  }
});

/* ==================================================
   💾 UPDATE BOOK
================================================== */

router.post(
  "/admin/update/:id",
  isAuth,
  isAdmin,
  upload.single("image"),
  async (req, res) => {

    try {

      const { title, author, price, stock, description } = req.body;

      const book = await Book.findById(req.params.id);
      if (!book) return res.redirect("/admin");

      const updateData = {
        title,
        author,
        price: Number(price),
        stock: Number(stock),
        description
      };

      if (req.file) {

        if (book.image && !book.image.includes("default.png")) {
          const oldPath = path.join(uploadPath, path.basename(book.image));
          await fs.unlink(oldPath).catch(() => {});
        }

        updateData.image = "/uploads/" + req.file.filename;
      }

      await Book.findByIdAndUpdate(req.params.id, updateData, {
        runValidators: true
      });

      res.redirect("/admin");

    } catch (error) {
      console.log("UPDATE ERROR:", error.message);
      res.redirect("/admin");
    }
  }
);


module.exports = router;