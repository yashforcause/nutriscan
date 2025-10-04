import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  heightCm: Number,
  weightKg: Number,
  age: Number,
  sex: { type: String, enum: ['male', 'female', 'other'] },
  healthConditions: [String],
  preferences: [String],
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('User', UserSchema);