import { Router } from "express";
import User from "../models/User.js";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";
import { logSafeError } from "../utils/logSafeError.js";

const router = Router();

router.use(verifyFirebaseToken);

function formatUserProfile(user) {
  return {
    id: user._id.toString(),
    firebaseUid: user.firebaseUid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

router.get("/me", async (req, res) => {
  try {
    const { uid, email, name, picture } = req.user;

    let user;
    try {
      user = await User.findOneAndUpdate(
        { firebaseUid: uid },
        {
          $setOnInsert: {
            firebaseUid: uid,
            email: email || null,
            displayName: name || null,
            photoURL: picture || null,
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
        user = await User.findOne({ firebaseUid: uid });
      } else {
        throw error;
      }
    }

    return res.status(200).json({
      success: true,
      user: formatUserProfile(user),
    });
  } catch (error) {
    logSafeError("GET /api/users/me error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load user profile.",
    });
  }
});

router.put("/me", async (req, res) => {
  try {
    const { displayName } = req.body || {};

    if (typeof displayName !== "string") {
      return res.status(400).json({
        success: false,
        message: "displayName must be a string.",
      });
    }

    const trimmedName = displayName.trim();
    if (trimmedName.length === 0 || trimmedName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "displayName must be between 1 and 80 characters.",
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      { $set: { displayName: trimmedName } },
      { returnDocument: "after", runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: formatUserProfile(updatedUser),
    });
  } catch (error) {
    logSafeError("PUT /api/users/me error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update user profile.",
    });
  }
});

router.delete("/me", async (req, res) => {
  try {
    const deletedUser = await User.findOneAndDelete({
      firebaseUid: req.user.uid,
    });

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "User profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User profile deleted.",
    });
  } catch (error) {
    logSafeError("DELETE /api/users/me error", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete user profile.",
    });
  }
});

export default router;
