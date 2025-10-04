import mongoose from "mongoose";

const MealScanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  imageUrl: String,
  labels: [String],
  items: [{ name: String, confidence: Number, calories: Number, portion: String }],
  totalCalories: Number,
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('MealScan', MealScanSchema);