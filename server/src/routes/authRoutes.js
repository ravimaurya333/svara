import { Router } from "express";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";

const router = Router();

router.get("/me", verifyFirebaseToken, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      uid: req.user.uid,
      email: req.user.email,
      emailVerified: req.user.emailVerified,
      name: req.user.name,
    },
  });
});

export default router;
