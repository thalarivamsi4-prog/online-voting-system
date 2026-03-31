const express = require("express");
const path = require("path");

const app = express();

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const userRoutes = require("./routes/user");
app.use("/", userRoutes);

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});