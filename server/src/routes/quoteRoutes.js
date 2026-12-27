import { Router } from "express";
import Favorite from "../models/Favorite.js";
import { QUOTES, QUOTES_BY_ID } from "../data/quotes.js";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";
import { logSafeError } from "../utils/logSafeError.js";

const router = Router();
const MS_PER_DAY = 86_400_000;

export function getUtcDateKey(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getQuoteForUtcDate(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  const utcDayNumber = Math.floor(Date.UTC(year, month, day) / MS_PER_DAY);
  const index = ((utcDayNumber % QUOTES.length) + QUOTES.length) % QUOTES.length;

  return {
    dateKey: getUtcDateKey(date),
    quote: QUOTES[index],
  };
}

// Public endpoint: deterministic daily quote based on server UTC date
router.get("/today", (req, res) => {
  const { dateKey, quote } = getQuoteForUtcDate(new Date());

  return res.status(200).json({
    success: true,
    dateKey,
    quote,
  });
});

// Authenticated endpoints: user favorites
router.get("/favorites", verifyFirebaseToken, async (req, res) => {
  try {
    const records = await Favorite.find({ firebaseUid: req.user.uid })
      .sort({ createdAt: -1 })
      .lean();

    const favorites = records
      .map((record) => {
        const quote = QUOTES_BY_ID.get(record.quoteId);
        if (!quote) return null;
        return {
          quoteId: record.quoteId,
          createdAt: record.createdAt,
          quote,
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      favorites,
    });
  } catch (error) {
    logSafeError("GET /api/quotes/favorites error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load favorite quotes.",
    });
  }
});

router.post("/:id/favorite", verifyFirebaseToken, async (req, res) => {
  try {
    const quoteId = req.params.id;
    if (!QUOTES_BY_ID.has(quoteId)) {
      return res.status(404).json({
        success: false,
        message: "Quote not found.",
      });
    }

    const filter = { firebaseUid: req.user.uid, quoteId };

    let favorite;
    try {
      favorite = await Favorite.findOneAndUpdate(
        filter,
        {
          $setOnInsert: {
            firebaseUid: req.user.uid,
            quoteId,
          },
        },
        {
          returnDocument: "after",
          upsert: true,
          setDefaultsOnInsert: true,
        }
      );
    } catch (error) {
      if (error?.code === 11000) {
        favorite = await Favorite.findOne(filter);
      } else {
        throw error;
      }
    }

    return res.status(200).json({
      success: true,
      favorite: {
        quoteId: favorite.quoteId,
        createdAt: favorite.createdAt,
      },
    });
  } catch (error) {
    logSafeError("POST /api/quotes/:id/favorite error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save favorite quote.",
    });
  }
});

router.delete("/:id/favorite", verifyFirebaseToken, async (req, res) => {
  try {
    const quoteId = req.params.id;
    if (!QUOTES_BY_ID.has(quoteId)) {
      return res.status(404).json({
        success: false,
        message: "Quote not found.",
      });
    }

    await Favorite.findOneAndDelete({
      firebaseUid: req.user.uid,
      quoteId,
    });

    return res.status(200).json({
      success: true,
      message: "Quote removed from favorites.",
    });
  } catch (error) {
    logSafeError("DELETE /api/quotes/:id/favorite error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to remove favorite quote.",
    });
  }
});

export default router;
