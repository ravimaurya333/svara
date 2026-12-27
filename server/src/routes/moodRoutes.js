import { Router } from "express";
import Mood, { VALID_MOODS } from "../models/Mood.js";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";
import { logSafeError } from "../utils/logSafeError.js";

const router = Router();

router.use(verifyFirebaseToken);

function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function formatMoodEntry(entry) {
  return {
    id: entry._id.toString(),
    dateKey: entry.dateKey,
    mood: entry.mood,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

router.post("/", async (req, res) => {
  try {
    const { mood, dateKey } = req.body || {};

    if (typeof mood !== "string" || !VALID_MOODS.includes(mood)) {
      return res.status(400).json({
        success: false,
        message: `mood must be one of: ${VALID_MOODS.join(", ")}.`,
      });
    }

    if (!isValidDateKey(dateKey)) {
      return res.status(400).json({
        success: false,
        message: "dateKey must be a valid calendar date in YYYY-MM-DD format.",
      });
    }

    const filter = { firebaseUid: req.user.uid, dateKey };

    let entry;
    try {
      entry = await Mood.findOneAndUpdate(
        filter,
        {
          $set: { mood },
          $setOnInsert: { firebaseUid: req.user.uid, dateKey },
        },
        {
          returnDocument: "after",
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );
    } catch (error) {
      if (error?.code === 11000) {
        entry = await Mood.findOneAndUpdate(
          filter,
          { $set: { mood } },
          { returnDocument: "after", runValidators: true }
        );
      } else {
        throw error;
      }
    }

    return res.status(200).json({
      success: true,
      entry: formatMoodEntry(entry),
    });
  } catch (error) {
    logSafeError("POST /api/moods error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save mood check-in.",
    });
  }
});

router.get("/", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = { firebaseUid: req.user.uid };

    if (startDate !== undefined || endDate !== undefined) {
      query.dateKey = {};

      if (startDate !== undefined) {
        if (!isValidDateKey(startDate)) {
          return res.status(400).json({
            success: false,
            message: "startDate must be a valid YYYY-MM-DD date.",
          });
        }
        query.dateKey.$gte = startDate;
      }

      if (endDate !== undefined) {
        if (!isValidDateKey(endDate)) {
          return res.status(400).json({
            success: false,
            message: "endDate must be a valid YYYY-MM-DD date.",
          });
        }
        query.dateKey.$lte = endDate;
      }
    }

    const entries = await Mood.find(query).sort({ dateKey: -1 }).lean();

    return res.status(200).json({
      success: true,
      entries: entries.map(formatMoodEntry),
    });
  } catch (error) {
    logSafeError("GET /api/moods error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load mood history.",
    });
  }
});

router.get("/:dateKey", async (req, res) => {
  try {
    const { dateKey } = req.params;

    if (!isValidDateKey(dateKey)) {
      return res.status(400).json({
        success: false,
        message: "dateKey must be a valid calendar date in YYYY-MM-DD format.",
      });
    }

    const entry = await Mood.findOne({
      firebaseUid: req.user.uid,
      dateKey,
    }).lean();

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "No mood entry found for this date.",
      });
    }

    return res.status(200).json({
      success: true,
      entry: formatMoodEntry(entry),
    });
  } catch (error) {
    logSafeError("GET /api/moods/:dateKey error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load mood for this date.",
    });
  }
});

export default router;
