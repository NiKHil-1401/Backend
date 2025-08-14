import { Router } from "express";
import {loginUser, logoutUser, registerUser,refreshAccesstoken} from "../controllers/user.controllers.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/authmiddleware.js";

const router = Router()

router.route("/register").post(upload.fields([{
    name:"avatar",
    maxCount:1
},
{
    name:"coverImage",
    maxCount:1
}
]),registerUser)

router.route("/login").post(loginUser)

//Secured routes

router.route("/logout").post(verifyJWT,logoutUser)
router.route("/refesh-tokens").post(refreshAccesstoken)
export default router