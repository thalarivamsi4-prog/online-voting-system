const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "voter_user",
    password: "voter_pass",
    database: "voting_system"
});

db.connect((err) => {
    if (err) {
        console.log("Database connection failed:", err);
    } else {
        console.log("MySQL Connected");
    }
});

module.exports = db;