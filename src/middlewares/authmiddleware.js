import jwt from "jsonwebtoken";
import { Apierror } from "../utils/apierror.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";


export const verifyJWT =asyncHandler(async(req,res,next)=>{
try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.
        replace("Bearer","")
    
        if (!token) {
            throw new Apierror(401,"unauthorized request")
        }
    
        const decodedToken = jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
    
        const user = await User.findById(decodedToken?._id).select("-password -refershtoken")
    
        if (!user) {
            throw new Apierror(401,"Invalid Access token")
        }
    
        req.user = user;
        next()
} catch (error) {
    throw new Apierror(401,error?.message || "Invalid access token")
}
})