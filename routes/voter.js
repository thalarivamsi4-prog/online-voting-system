const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const saltRounds = 10;

// Home
router.get("/", (req, res) => {
    res.render("home");
});

// Voter login page
router.get("/login", (req, res) => {
    res.render("voter-login");
});

// Voter registration page
router.get("/register", (req, res) => {
    res.render("voter-signup");
});

// Voter registration handle
router.post("/register", (req, res) => {
    const { email, password } = req.body;

    // Hash the password for security
    bcrypt.hash(password, saltRounds, (errHash, hash) => {
        if (errHash) throw errHash;

        db.query("INSERT INTO voters (email, password) VALUES (?, ?)", [email, hash], (err) => {
            if (err) {
                console.log(err);
                return res.send("Error: Account already exists or database error.");
            }
            res.render("voter-login", { message: "Account secured and created! You can now login." });
        });
    });
});

// Login check
router.post("/login", (req, res) => {
    const { email, password } = req.body;

    db.query("SELECT * FROM election_settings WHERE id=1", (errSet, settings) => {
        if (errSet) throw errSet;
        const now = new Date();
        const { start_time, end_time, is_active } = settings[0];

        if (!is_active || now < new Date(start_time) || now > new Date(end_time)) {
            return res.send("<h2>The election is currently CLOSED. Check back later!</h2>");
        }

        // Find the user by email
        db.query(
            "SELECT * FROM voters WHERE email=?",
            [email],
            (err, results) => {
                if (err) throw err;

                if (results.length > 0) {
                    const voter = results[0];

                    // Verify the hashed password
                    bcrypt.compare(password, voter.password, (errComp, match) => {
                        if (errComp) throw errComp;

                        if (match) {
                            const otp = Math.floor(100000 + Math.random() * 900000).toString();
                            db.query(
                                "UPDATE voters SET otp=? WHERE id=?",
                                [otp, voter.id],
                                (err2) => {
                                    if (err2) throw err2;
                                    req.session.voterId = voter.id;
                                    console.log("OTP:", otp);
                                    res.render("otp", { otp });
                                }
                            );
                        } else {
                            console.log("Invalid credentials for email:", email);
                            res.send("Invalid login credentials.");
                        }
                    });
                } else {
                    console.log("No voter found with email:", email);
                    res.send("Invalid login credentials.");
                }
            }
        );
    });
});

// OTP verify
router.post("/verify-otp", (req, res) => {
    const { otp } = req.body;
    const voterId = req.session.voterId;

    db.query(
        "SELECT * FROM voters WHERE id=?",
        [voterId],
        (err, results) => {
            if (err) throw err;
            if (results.length > 0) {
                const storedOtp = results[0].otp;
                console.log(`Checking OTP: Entered [${otp}] | Stored [${storedOtp}]`);

                if (otp === storedOtp) {
                    db.query(
                        "UPDATE voters SET is_verified=1 WHERE id=?",
                        [voterId],
                        () => {
                            db.query("SELECT * FROM candidates", (err2, candidates) => {
                                if (err2) throw err2;
                                res.render("vote", { candidates });
                            });
                        }
                    );
                } else {
                    res.send("Wrong OTP");
                }
            } else {
                res.send("Session expired. Please login again.");
            }
        }
    );
});

// Submit vote
router.post("/vote", (req, res) => {
    const voterId = req.session.voterId;
    const candidateId = req.body.candidate_id;

    if (!voterId) return res.send("Session expired. Please login again.");

    // Check if voter has already voted
    db.query(
        "SELECT has_voted FROM voters WHERE id=?",
        [voterId],
        (err, results) => {
            if (err) throw err;

            if (results.length === 0) return res.send("Voter not found.");

            if (results[0].has_voted) {
                return res.send("<div class='container py-5 text-center'><h2 class='text-danger'>🛑 ACCESS DENIED: You have already cast your vote!</h2><a href='/' class='btn btn-primary mt-3'>Go Home</a></div>");
            } else {
                // Blockchain Idea: Create SHA256 hash using Voter ID + Candidate ID + Secret Salt
                const secretSalt = "VoteSecure2026";
                const hashData = `${voterId}-${candidateId}-${Date.now()}-${secretSalt}`;
                const voteHash = crypto.createHash('sha256').update(hashData).digest('hex');

                // Record the vote with its unique digital fingerprint
                db.query(
                    "INSERT INTO votes (voter_id, candidate_id, vote_hash) VALUES (?, ?, ?)",
                    [voterId, candidateId, voteHash],
                    (err2) => {
                        if (err2) throw err2;

                        // Lock the voter account
                        db.query(
                            "UPDATE voters SET has_voted=1 WHERE id=?",
                            [voterId],
                            () => {
                                res.render("success", { voteHash }); // Pass hash to success page
                            }
                        );
                    }
                );
            }
        }
    );
});

module.exports = router;
