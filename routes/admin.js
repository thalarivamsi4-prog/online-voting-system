const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcrypt");

// Admin login page
router.get("/login", (req, res) => {
    res.render("admin-login");
});

// Admin login check
router.post("/login", (req, res) => {
    const { username, password } = req.body;

    db.query(
        "SELECT * FROM admins WHERE username=?",
        [username],
        (err, results) => {
            if (err) throw err;

            if (results.length > 0) {
                const admin = results[0];
                bcrypt.compare(password, admin.password, (errComp, match) => {
                    if (errComp) throw errComp;

                    if (match) {
                        req.session.adminId = admin.id;
                        res.redirect("/admin/dashboard");
                    } else {
                        console.log("Invalid admin password for user:", username);
                        res.send("Invalid admin credentials.");
                    }
                });
            } else {
                console.log("No admin found with username:", username);
                res.send("Invalid admin credentials.");
            }
        }
    );
});

// Admin dashboard view
router.get("/dashboard", (req, res) => {
    if (!req.session.adminId) return res.redirect("/admin/login");

    db.query(`
        SELECT candidates.name, candidates.party, COUNT(votes.id) AS total_votes
        FROM candidates
        LEFT JOIN votes ON candidates.id = votes.candidate_id
        GROUP BY candidates.id
    `, (err, voteResults) => {
        if (err) throw err;
        db.query("SELECT * FROM election_settings WHERE id=1", (err2, settings) => {
            if (err2) throw err2;
            db.query(`
                SELECT voters.email, candidates.name as candidate, votes.vote_hash, votes.id
                FROM votes
                JOIN voters ON votes.voter_id = voters.id
                JOIN candidates ON votes.candidate_id = candidates.id
                ORDER BY votes.id DESC LIMIT 5
            `, (err3, recentVotes) => {
                if (err3) throw err3;
                res.render("admin-dashboard", {
                    voteResults,
                    settings: settings[0],
                    recentVotes
                });
            });
        });
    });
});

// Update election settings
router.post("/update-settings", (req, res) => {
    if (!req.session.adminId) return res.send("Unauthorized");
    const { start_time, end_time, is_active } = req.body;
    db.query(
        "UPDATE election_settings SET start_time=?, end_time=?, is_active=? WHERE id=1",
        [start_time, end_time, is_active === "1" ? 1 : 0],
        (err) => {
            if (err) throw err;
            res.redirect("/admin/dashboard");
        }
    );
});

// Remove specific vote
router.get("/remove-vote/:id", (req, res) => {
    if (!req.session.adminId) return res.send("Unauthorized");
    const voteId = req.params.id;

    // First find the voter_id associated with this vote
    db.query("SELECT voter_id FROM votes WHERE id=?", [voteId], (err, results) => {
        if (err) throw err;
        if (results.length === 0) return res.send("Vote not found");

        const voterId = results[0].voter_id;

        // Delete the vote record
        db.query("DELETE FROM votes WHERE id=?", [voteId], (err2) => {
            if (err2) throw err2;

            // Reset voter status so they are cleared
            db.query("UPDATE voters SET has_voted=0 WHERE id=?", [voterId], (err3) => {
                if (err3) throw err3;
                res.redirect("/admin/dashboard");
            });
        });
    });
});

module.exports = router;