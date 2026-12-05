const mongoose = require("mongoose");

// Generic atomic counter (used for gap-free, per-financial-year invoice numbers).
const counterSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model("Counter", counterSchema);
