// Load environment variables from .env FIRST
if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");
const ExpressError = require("./utils/ExpressError.js");

// Route files
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const dbUrl = process.env.ATLASDB_URL;

// ── Connect to MongoDB ──────────────────────────────────────
async function main() {
  await mongoose.connect(dbUrl);
  console.log("Connected to DB");
}
main().catch((err) => console.log(err));

// ── App Settings ────────────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.engine("ejs", ejsMate);           // use ejs-mate for layouts

// ── Middleware ───────────────────────────────────────────────
app.use(express.urlencoded({ extended: true })); // parse form data
app.use(express.json());
app.use(methodOverride("_method"));              // allow PUT/DELETE from forms
app.use(express.static(path.join(__dirname, "/public"))); // serve static files

// ── Session Store ────────────────────────────────────────────
const store = MongoStore.create({
  mongoUrl: dbUrl,
  crypto: { secret: process.env.SECRET },
  touchAfter: 24 * 3600,              // only update session once per day
});

store.on("error", (err) => console.log("SESSION STORE ERROR", err));

const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,                   // prevents XSS attacks
  },
};

app.use(session(sessionOptions));
app.use(flash());

// ── Passport Setup ───────────────────────────────────────────
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());   // saves user to session
passport.deserializeUser(User.deserializeUser()); // reads user from session

// ── Global Locals ─────────────────────────────────────────────
// These are available in EVERY EJS template automatically
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;       // currently logged in user (or undefined)
  next();
});

// ── Routes ───────────────────────────────────────────────────
app.get("/", (req, res) => res.redirect("/listings"));
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

// ── 404 Handler ──────────────────────────────────────────────
app.all("*", (req, res, next) => {
  next(new ExpressError(404, "Page not found!"));
});

// ── Global Error Handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  const { statusCode = 500, message = "Something went wrong" } = err;
  res.status(statusCode).render("error.ejs", { message });
});

// ── Start Server ──────────────────────────────────────────────
app.listen(8080, () => {
  console.log("Server running on port 8080");
});