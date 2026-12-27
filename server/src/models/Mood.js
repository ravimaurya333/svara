import mongoose from "mongoose";

export const VALID_MOODS = ["Calm", "Grounded", "Reflective", "Tired", "Overwhelmed"];

const moodSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      required: true,
      trim: true,
    },
    dateKey: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "dateKey must be in YYYY-MM-DD format"],
    },
    mood: {
      type: String,
      required: true,
      enum: VALID_MOODS,
    },
  },
  {
    timestamps: true,
  }
);

moodSchema.index({ firebaseUid: 1, dateKey: 1 }, { unique: true });

const Mood = mongoose.models.Mood || mongoose.model("Mood", moodSchema);

export default Mood;
