
require("dotenv").config();

const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const flash = require("connect-flash");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const jwt = require("jsonwebtoken");

const connectDB = require("./config/db");
const Cart = require("./models/Cart");

const app = express();

/* =========================================
   ENVIRONMENT CHECK
========================================= */

const requiredEnv = [
    "MONGO_URI",
    "JWT_SECRET",
    "SESSION_SECRET"
];

for (const key of requiredEnv) {
    if (!process.env[key]) {
        throw new Error(
            `${key} is missing in environment variables`
        );
    }
}

/* =========================================
   TRUST PROXY
========================================= */

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

/* =========================================
   SECURITY
========================================= */

app.use(
    helmet({
        contentSecurityPolicy: false
    })
);

/* =========================================
   VIEW ENGINE
========================================= */

app.set("view engine", "ejs");

app.set(
    "views",
    path.join(__dirname, "../frontend/views")
);

/* =========================================
   STATIC FILES
========================================= */

const publicPath = path.join(
    __dirname,
    "../frontend/public"
);

app.use(express.static(publicPath));

app.use(
    "/uploads",
    express.static(path.join(publicPath, "uploads"))
);

/* =========================================
   BODY PARSER
========================================= */

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

/* =========================================
   MONGO SANITIZE
========================================= */

app.use(mongoSanitize());

/* =========================================
   SESSION
========================================= */

app.use(
    session({
        name: "bookstore_session",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24
        }
    })
);

app.use(flash());

/* =========================================
   RATE LIMIT
========================================= */

if (process.env.NODE_ENV === "production") {

    // General website limiter
    const generalLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 1000,
        message: "Too many requests. Please try again later."
    });

    app.use(generalLimiter);

    // Login limiter: 10 attempts per minute
    const loginLimiter = rateLimit({
        windowMs: 1 * 60 * 1000,
        max: 10,
        message: "Too many login attempts. Please try again after 1 minute.",
        standardHeaders: "draft-8",
        legacyHeaders: false
    });

    app.use("/auth", (req, res, next) => {

        if (
            req.method === "POST" &&
            req.path === "/login"
        ) {
            return loginLimiter(req, res, next);
        }

        next();

    });

}

/* =========================================
   JWT AUTHENTICATION
========================================= */

app.use((req, res, next) => {

    const token = req.cookies.token;

    if (!token) {

        req.user = null;
        res.locals.user = null;

        return next();
    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        res.locals.user = decoded;

    } catch (error) {

        res.clearCookie("token");

        req.user = null;
        res.locals.user = null;

    }

    next();

});

/* =========================================
   GLOBAL TEMPLATE VARIABLES
========================================= */

app.use((req, res, next) => {

    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");

    next();

});

/* =========================================
   CART BADGE COUNT
========================================= */

app.use(async (req, res, next) => {

    try {

        if (req.user && req.user.id) {

            const cart = await Cart.findOne({
                user: req.user.id
            });

            res.locals.cartCount = cart
                ? cart.items.length
                : 0;

        } else {

            res.locals.cartCount = 0;

        }

    } catch (error) {

        console.error(
            "Cart count error:",
            error.message
        );

        res.locals.cartCount = 0;

    }

    next();

});

/* =========================================
   PRIVACY POLICY PAGE
========================================= */

app.get("/privacy-policy", (req, res) => {

    res.render("privacy", {
        title: "Privacy Policy | Online Bookstore"
    });

});

/* =========================================
   TERMS AND CONDITIONS PAGE
========================================= */

app.get("/terms", (req, res) => {

    res.render("terms", {
        title: "Terms & Conditions | Online Bookstore"
    });

});

/* =========================================
   MAIN WEBSITE ROUTES
========================================= */

app.use("/", require("./routes/bookRoutes"));

app.use("/auth", require("./routes/authRoutes"));

app.use("/cart", require("./routes/cartRoutes"));

app.use("/order", require("./routes/orderRoutes"));

app.use("/address", require("./routes/addressRoutes"));

app.use("/user", require("./routes/userRoutes"));

app.use("/admin", require("./routes/adminRoutes"));

app.use("/", require("./routes/pageRoutes"));

app.use("/", require("./routes/contactRoutes"));

/* =========================================
   404 HANDLER
========================================= */

app.use((req, res) => {

    res.status(404).render("404");

});

/* =========================================
   GLOBAL ERROR HANDLER
========================================= */

app.use((err, req, res, next) => {

    console.error("GLOBAL ERROR:", err);

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).render("error", {
        message:
            process.env.NODE_ENV === "development"
                ? err.message
                : "Something went wrong!"
    });

});

/* =========================================
   START SERVER AFTER DATABASE CONNECTION
========================================= */

const PORT = process.env.PORT || 5000;

const startServer = async () => {

    try {

        await connectDB();

        app.listen(PORT, "0.0.0.0", () => {

            console.log("--------------------------------");
            console.log("ONLINE BOOK STORE STARTED");
            console.log(`PORT: ${PORT}`);
            console.log(`MODE: ${process.env.NODE_ENV || "development"}`);
            console.log("--------------------------------");

        });

    } catch (error) {

        console.error(
            "SERVER START ERROR:",
            error
        );

        process.exit(1);

    }

};

startServer();
