const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const path = require("path");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views")); // Fix for view lookup
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public"))); // Fix for static assets

app.use(session({
    secret: "votingsecret",
    resave: false,
    saveUninitialized: true
}));

const voterRoutes = require("./routes/voter");
const adminRoutes = require("./routes/admin");

app.use("/", voterRoutes);
app.use("/admin", adminRoutes);

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});