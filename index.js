const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); // serve uploaded files

// -------------------- FILE PATHS -------------------- //
const WORKS_FILE = path.join(__dirname, "works.json");
const CONTACTS_FILE = path.join(__dirname, "contacts.json");

// -------------------- UTILS -------------------- //
// Read JSON safely
const readJSON = (filePath) => {
  if (!fs.existsSync(filePath)) return [];
  const data = fs.readFileSync(filePath, "utf-8");
  try {
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error(`Error reading JSON from ${filePath}:`, error);
    return [];
  }
};

// Write JSON safely
const writeJSON = (filePath, data) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// -------------------- MULTER SETUP -------------------- //
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});

const upload = multer({ storage });

// Handle multiple file fields for works
const uploadFields = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "fullImage", maxCount: 1 },
]);

// -------------------- WORKS ROUTES -------------------- //

// Add a work
app.post("/api/addworks", uploadFields, (req, res) => {
  const { heading, description } = req.body;

  const imageUrl = req.files?.image ? `/uploads/${req.files.image[0].filename}` : null;
  const fullImageUrl = req.files?.fullImage ? `/uploads/${req.files.fullImage[0].filename}` : null;

  if (!heading || !description || !imageUrl || !fullImageUrl) {
    return res.status(400).json({ message: "All fields and both images are required!" });
  }

  const works = readJSON(WORKS_FILE);
  const newWork = {
    id: Date.now(),
    heading,
    description,
    image: imageUrl,
    fullImage: fullImageUrl,
  };

  works.push(newWork);
  writeJSON(WORKS_FILE, works);

  res.status(201).json(newWork);
});

// Get all works
app.get("/api/getallworks", (req, res) => {
  const works = readJSON(WORKS_FILE);
  res.json(works);
});

// -------------------- UPDATE WORK -------------------- //
app.put("/api/updatework/:id", uploadFields, (req, res) => {
  const { id } = req.params;
  const { heading, description } = req.body;
  const works = readJSON(WORKS_FILE);

  const workIndex = works.findIndex((w) => w.id == id);
  if (workIndex === -1) return res.status(404).json({ message: "Work not found" });

  // Update heading & description
  works[workIndex].heading = heading || works[workIndex].heading;
  works[workIndex].description = description || works[workIndex].description;

  // Update images if new files are uploaded
  if (req.files?.image) {
    // Delete old image file
    const oldImagePath = path.join(__dirname, works[workIndex].image);
    if (fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);

    works[workIndex].image = `/uploads/${req.files.image[0].filename}`;
  }

  if (req.files?.fullImage) {
    const oldFullImagePath = path.join(__dirname, works[workIndex].fullImage);
    if (fs.existsSync(oldFullImagePath)) fs.unlinkSync(oldFullImagePath);

    works[workIndex].fullImage = `/uploads/${req.files.fullImage[0].filename}`;
  }

  writeJSON(WORKS_FILE, works);
  res.json({ message: "Work updated successfully", work: works[workIndex] });
});

// -------------------- DELETE WORK -------------------- //
app.delete("/api/deletework/:id", (req, res) => {
  const { id } = req.params;
  const works = readJSON(WORKS_FILE);

  const workIndex = works.findIndex((w) => w.id == id);
  if (workIndex === -1) return res.status(404).json({ message: "Work not found" });

  // Delete image files
  const imagePath = path.join(__dirname, works[workIndex].image);
  if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);

  const fullImagePath = path.join(__dirname, works[workIndex].fullImage);
  if (fs.existsSync(fullImagePath)) fs.unlinkSync(fullImagePath);

  // Remove from array and write JSON
  works.splice(workIndex, 1);
  writeJSON(WORKS_FILE, works);

  res.json({ message: "Work deleted successfully" });
});

// -------------------- CONTACTS ROUTES -------------------- //

// Add a contact
app.post("/api/contacts", (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const contacts = readJSON(CONTACTS_FILE);
  contacts.push({ name, email, message, createdAt: new Date() });
  writeJSON(CONTACTS_FILE, contacts);

  res.json({ message: "Contact send successfully" });
});

// Get all contacts
app.get("/api/contacts", (req, res) => {
  const contacts = readJSON(CONTACTS_FILE);
  res.json(contacts);
});

// -------------------- ROOT ROUTE -------------------- //
app.get("/", (req, res) => {
  res.send("API is running 🚀. Use /api/getallworks or /api/contacts to get data.");
});

// -------------------- START SERVER -------------------- //
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on http://192.168.1.33:${PORT}`));
