import { asyncHandler } from "../utils/asyncHandler.js";
import { Apierror } from "../utils/apierror.js";
import { User } from "../models/user.model.js";
import { uploadOncloudinary } from "../utils/cloudnary.js";
import { Apiresponce } from "../utils/Apiresponce.js";
import { status } from "init";
import jwt from "jsonwebtoken";

const generateAccessAndRefereshTokens = async(userId)=>{
  try {
    const user =await User.findById(userId)

    const accessToken =user.generateAccessToken()
// console.log(accessToken)
    const refershtoken=user.generateRefreshToken() 
    // console.log(refershtoken)

    user.refershtoken=refershtoken
    await user.save({validateBeforeSave: false})

    return {accessToken,refershtoken}
  } catch (error) {
    throw new Apierror(500,"something went wrong while generating refeshand access token")
  }
}

const registerUser = asyncHandler(async (req, res) => {
  // get user details from forntend
  // vilidation - not empty
  // check if user already exists: username,Email
  // upload them to cloudnary ,avatar
  // creater user object - create entry in db
  // remove password and refresh token from response
  // check for user creation

  const { fullname, email, username, password } = req.body;
  //  console.log("email:",email) ;

  //    if (fullname===""){
  //     throw Apierror
  //    }
  if (
    [fullname, email, username, password].some((field) => field?.trim() === "")
  ) {
    throw new Apierror(400, "all fields are requied");
  }

  const existeduser = await User.findOne({
    $or: [{ username }, { email }],
  });
  if (existeduser) {
    throw new Apierror(404, "user is already existed");
  }
  // console.log (req.files)
  const avatarlocalPath = req.files?.avatar[0]?.path;
  const coverImageLocalPath = req.files?.coverImage[0]?.path;

  // let coverImageLocalPath;
  //   if (req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0) {
  //       coverImageLocalPath = req.files.coverImage[0].path
  //   }

  if (!avatarlocalPath) {
    throw new Apierror(400, "Avatar file is required");
  }

  const avatar = await uploadOncloudinary(avatarlocalPath);
  const coverImage = await uploadOncloudinary(coverImageLocalPath);

  if (!avatar) {
    throw new Apierror(400, "Avatar file is required");
  }
  const user = await User.create({
    fullname,
    avatar: avatar.url,
    coverImage: coverImage?.url || "",
    email,
    password,
    username: username.toLowerCase(),
  });
  const createUser = await User.findById(user._id).select(
    "-password -refershtoken"
  );
  if (!createUser) {
    throw new Apierror(500, "resgister the wrong user");
  }
  return res
    .status(201)
    .json(new Apiresponce(200, createUser, "user register succesfully"));
});

const loginUser = asyncHandler(async (req, res) => {
  //  req body ->Data
  // usernameor email
  //find the user
  //password check
  //access and referesh token
  //send cookie

  const { email, username, password } = req.body;

  if (!email && !username) {
    throw new Apierror(400, "username or email is requied");
  }

  const user=await User.findOne({
    $or: [{ email }, { username }],
  });
  if (!user) {
    throw new Apierror (404,"user is not found")
  }
  if (!password) {
    throw new Apierror(400,"password is required")
  }
  const  isPasswordValid=await user.isPasswordCorrect(password)

  if (!isPasswordValid) {
    throw new Apierror (404,"invalid user password")}

  const{accessToken,refershtoken} = await generateAccessAndRefereshTokens(user._id)

  const loggedinUser = await User.findById(user._id).select ("-password -refershtoken")

  const options={
    httpOnly:true,
    secure:true
  }

  return res
  .status(200)
  .cookie("accessToken",accessToken,options)
  .cookie("refreshtoken",refershtoken,options)
  .json(
    new Apiresponce(
      200,
      {
        user:loggedinUser,accessToken,refershtoken
      },
      "user logged in successfully"
    )
  )
});

const logoutUser = asyncHandler(async (req,res)=>{
  User.findByIdAndUpdate(req.user._id,{
    $set:{
      refershtoken:undefined}
    },
    {
      new:true
    }
  )
  const options = {
    httpOnly:true,
    secure:true
  }

  return res
  status(200)
  .clearCookie("accessToken",options)
  .clearCookie("refreshtoken",options)
  .json(new Apiresponce(200,{},"user logged out "))

  
})

const refreshAccesstoken = asyncHandler(async(req,res)=>{
  const incomingRefreshToken=req.cookies.refershtoken || req.body.refershtoken

  if (!incomingRefreshToken){
    throw new Apierror(401,"unauthoried request")
  }

 try {
   const decodedToken=jwt.verify(
     incomingRefreshToken,
     process.env.REFRESH_TOKEN_SECRET
   )
   const user=await User.findById(decodedToken?._id)
     if (!user){
     throw new Apierror(401,"invalid refresh token")
   }
   if (incomingRefreshToken !== user?. refershtoken){
     throw new Apierror(401,"refresh token is expired or used")
   }
 
   const options={
     httpOnly:true,
     secure:true
   }
 
   // const {accessToken,newRefreshtoken}
 
   const {accessToken,newrefershtoken}=await generateAccessAndRefereshTokens(user._id)
 
   return res
   .status(200)
   .cookie("accessToken",accessToken,options)
   .cookie("refreshToken",newrefershtoken,options)
   .json(
     new Apiresponce(
       200,
       {accessToken,refershtoken:newrefershtoken},
       "Acces token refreshed"
     )
   )
 } catch (error) {
    throw new Apierror(401,error?.message||"invalies refesh token")
 }
})

const changeCurrentPassword =asyncHandler(async(req,res)=>{
  const {oldPassword,newPassword}=req.body

  const user = await User.findById(req.user?._id)
  const isPasswordCorrect= await user.isPasswordCorrect(oldPassword)

  if (!isPasswordCorrect) {
    throw new Apierror(404,"password is not correct")
  }

  user.password = newPassword
  await user.save({validateBeforeSave:false})

  return res 
  .status(200)
  .json(new Apiresponce(200,{},"password changed"))
})

const getCurrentUser = asyncHandler(async(req,res)=>{
  return res
  .status(200)
  .json(new Apiresponce(200,req.user,"current user fetech"))
})

const updateAccountDetails = asyncHandler(async(req,res)=>{
  const {fullname,email}=req.body

  if (!fullname||!email){
    throw new Apierror(401,"all fields are required")
  }

  const user=await User.findByIdAndUpdate(
    req.user?._id,{
      $set:{
        fullname,
        email:email
      }
    },
    {new:true}
  ).select("-password")

  return res
  .status(200)
  .json(new Apiresponce(200,user,"account details updated successfully"))
})

const updateUserAvatar = asyncHandler(async(req,res)=>{
  const {avatarlocalPath,newavatarlocalPath} = req.file?.path

  if (!avatarlocalPath) {
    throw new Apierror(400,"avtar file is missing")
    
  }
  
  const  avatar = await uploadOncloudinary(avatarlocalPath)

  if (! avatar.url) {
      throw new Apierror(400,"Error while uploding on avatar")   
  }
  const user=await User.findByIdAndUpdate(
    req.user?._id,{
      $set:{
        avatar: avatar.url
      }
    },
    {new:true}
  ).select("-password")

  user.avatarlocalPath= newavatarlocalPath
  await user.save({validateBeforeSave:false})

  return res
  .status(200)
  .json(new Apiresponce(200,user,"avtar has been uploaded"))
})

const updateUsercoverImage = asyncHandler(async(req,res)=>{
  const coverImagelocalPath = req.file?.path

  if (!coverImagelocalPath) {
    throw new Apierror(400,"avtar file is missing")
    
  }
  const  coverimage = await uploadOncloudinary(avatarlocalPath)

  if (!coverimage.url) {
      throw new Apierror(400,"Error while uploding on avatar")   
  }
  const user=await User.findByIdAndUpdate(
    req.user?._id,{
      $set:{
        coverimage: coverimage.url
      }
    },
    {new:true}
  ).select("-password")

  return res
  .status(200)
  .json(new Apiresponce(200,user,"coverImage has been uploaded"))
})

const getUserChannelProfile=asyncHandler(async(req,res)=>{
  const {username} =req.params
  if (!username?.trim()) {
    throw new Apierror(400,"username is missing")
  }
  const Channel =await User.aggregate([{
    $match:{
      username:username?.toLowerCase()
    }},
   { $lookup:{
      from:"subscriptions",
      localField:"_id",
      foreignField:"channel",
      as:"subscribers"
    }},
    {
      $lookup:{
        from:"subscriptions",
      localField:"_id",
      foreignField:"subscriber",
      as:"subscribedTo"
      }
    },
    {
      $addFields:{
        subscribersCount:{
          $size:"$subscribers"
        },
        channelsSubscribedToCount:{
          $size:"$subscribedTo"
        },
        isSubscribed:{
          $cond:{
            if:{$in:[req.user?._id,"subscribers.subscriber"]},then:true,
            else:false
          }
        }
      }
    },
    {
      $project:{
        fullname:1,
        username:1,
        subscribersCount:1,
        channelsSubscribedToCount:1,
        isSubscribed:1,
        avatar:1,
        coverImage:1,
        email:1
      }
    }
  ])
  if (!Channel?.length) {
    throw new Apierror(404,"channel does not exists")
  }
  return res
  .status(200)
  .json(
    new Apiresponce(200,Channel[0],"User channel fetch")
  )
})


export { registerUser, loginUser, logoutUser,refreshAccesstoken,changeCurrentPassword,getCurrentUser,
  updateAccountDetails,updateUserAvatar,updateUsercoverImage
 };
