import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      required: true,
      trim: true,
    },
    quoteId: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

favoriteSchema.index({ firebaseUid: 1, quoteId: 1 }, { unique: true });

const Favorite = mongoose.models.Favorite || mongoose.model("Favorite", favoriteSchema);

export default Favorite;
