import express from "express";
import mongoose from "mongoose";
import axios from "axios";
import dotenv from "dotenv";
import multer from "multer";
import User from "./models/User.js";
import MealScan from "./models/MealScan.js";

dotenv.config();
const app = express();
const upload = multer();
app.use(express.json());

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

async function detectFoodLabels(base64) {
  const res = await axios.post(
    `https://vision.googleapis.com/v1/images:annotate?key=${process.env.GOOGLE_VISION_KEY}`,
    { requests: [{ image: { content: base64 }, features: [{ type: "LABEL_DETECTION", maxResults: 6 }] }] }
  );
  const labels = res.data.responses[0].labelAnnotations || [];
  return labels.map(l => ({ description: l.description, score: l.score }));
}

async function lookupNutrition(label) {
  try {
    const res = await axios.get("https://trackapi.nutritionix.com/v2/search/instant", {
      params: { query: label },
      headers: {
        "x-app-id": process.env.NUTRITIONIX_APP_ID,
        "x-app-key": process.env.NUTRITIONIX_APP_KEY
      }
    });
    const first = res.data.common?.[0];
    if (!first) return null;
    return { name: first.food_name, calories: 250, portion: "serving" };
  } catch {
    return null;
  }
}

app.post("/api/scan", upload.single("image"), async (req, res) => {
  try {
    const base64 = req.file?.buffer.toString("base64");
    if (!base64) return res.status(400).json({ error: "image required" });

    const labels = await detectFoodLabels(base64);
    const items = [];
    let total = 0;
    for (const l of labels) {
      const n = await lookupNutrition(l.description);
      if (n) {
        items.push({ name: n.name, confidence: l.score, calories: n.calories, portion: n.portion });
        total += n.calories;
      }
    }
    const scan = await MealScan.create({
      imageUrl: null,
      labels: labels.map(l => l.description),
      items,
      totalCalories: total
    });
    res.json(scan);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function calcBMR({ weightKg, heightCm, age, sex }) {
  return sex === "male"
    ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
    : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
}

app.get("/api/users/:id/diet", async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) return res.status(404).json({ error: "not found" });
  const bmr = calcBMR(user);
  const tdee = bmr * 1.375;
  const calTarget = user.healthConditions.includes("weight_loss") ? tdee - 500 : tdee;
  res.json({
    bmr,
    tdee,
    calTarget,
    macros: {
      proteinG: Math.round(user.weightKg * 1.2),
      fatG: Math.round((0.25 * calTarget) / 9)
    }
  });
});

app.get("/", (_, res) => res.send("NutriScan API running"));
app.listen(3000, () => console.log("Server running"));