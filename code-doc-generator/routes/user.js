const express = require("express");
const router = express.Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const STORAGE_PATH = path.join(__dirname, "../storage/docs.json");

// Ensure storage exists
if (!fs.existsSync(STORAGE_PATH)) {
    fs.mkdirSync(path.dirname(STORAGE_PATH), { recursive: true });
    fs.writeFileSync(STORAGE_PATH, "[]");
}

const getStoredDocs = () => {
    try {
        const data = fs.readFileSync(STORAGE_PATH, "utf-8");
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
};

const storeDoc = (doc) => {
    const docs = getStoredDocs();
    docs.push(doc);
    fs.writeFileSync(STORAGE_PATH, JSON.stringify(docs, null, 2));
};

// parser with explanations
const analyzeCode = (code, fileName) => {
    const lines = code.split('\n');
    const components = [];
    const id = Date.now().toString();
    const ext = fileName.split('.').pop().toLowerCase();

    // Improved Analysis Engine
    lines.forEach((line, index) => {
        let match;
        // JS Function
        if ((match = line.match(/function\s+(\w+)\s*\(/)) || (match = line.match(/(?:const|let|var)\s+(\w+)\s*=\s*(?:\([^)]*\)|[^=]+)\s*=>/))) {
            components.push({
                name: match[1],
                line: index + 1,
                explanation: `Detected JavaScript function '${match[1]}'. Looks like it handles some logic defined in the following block. Functions are the building blocks of modular code.`
            });
        }
        // Python Def
        else if (match = line.match(/def\s+(\w+)\s*\(/)) {
            components.push({
                name: match[1],
                line: index + 1,
                explanation: `Python function '${match[1]}'. This block defines reusable logic within your script, facilitating modular design and code reusability.`
            });
        }
        // Class
        else if (match = line.match(/class\s+(\w+)/)) {
            components.push({
                name: match[1],
                line: index + 1,
                explanation: `Found class '${match[1]}'. This is a principal structural component, encapsulating properties and methods to model a complex entity.`
            });
        }
    });

    const lang = ext === 'js' ? 'javascript' : ext === 'py' ? 'python' : ext;

    return {
        id,
        fileName,
        lang,
        timestamp: new Date().toLocaleString(),
        functions: components,
        rawCode: code
    };
};

// storage
const storage = multer.diskStorage({
    destination: "uploads/",
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({ storage });

// home page
router.get("/", (req, res) => {
    res.render("home");
});

// upload page
router.get("/upload", (req, res) => {
    res.render("upload");
});

// dashboard
router.get("/dashboard", (req, res) => {
    const docs = getStoredDocs();
    res.render("dashboard", { docs });
});

// view specific doc
router.get("/view/:id", (req, res) => {
    const docs = getStoredDocs();
    const doc = docs.find(d => d.id === req.params.id);
    if (doc) {
        res.render("result", { result: doc, code: doc.rawCode });
    } else {
        res.status(404).send("Documentation not found.");
    }
});

// download MD
router.get("/download/:id", (req, res) => {
    const docs = getStoredDocs();
    const doc = docs.find(d => d.id === req.params.id);
    if (!doc) return res.status(404).send("Not found");

    let md = `# Documentation for ${doc.fileName}\n\n`;
    md += `**Date Created:** ${doc.timestamp}\n\n`;
    md += `## Components Analysis\n\n`;
    doc.functions.forEach(f => {
        md += `### ${f.name}\n- **Line:** ${f.line}\n- **Analysis:** ${f.explanation}\n\n`;
    });
    md += `## Source Code\n\n\`\`\`${doc.lang}\n${doc.rawCode}\n\`\`\``;

    const exportPath = path.join(__dirname, `../uploads/doc_${doc.id}.md`);
    fs.writeFileSync(exportPath, md);
    res.download(exportPath);
});

// upload file process
router.post("/upload", upload.single("codefile"), (req, res) => {
    if (!req.file) return res.status(400).send("No file uploaded");

    const filePath = req.file.path;
    const code = fs.readFileSync(filePath, "utf-8");

    const result = analyzeCode(code, req.file.originalname);

    // Store it permanently
    storeDoc(result);

    res.render("result", { result, code });
});

module.exports = router;