import { v2 as cloudinary } from "cloudinary";
// import { response } from "express";
import fs from "fs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOncloudinary = async (localFilePath) => {
  try {
    if (!localFilePath) return null;
    //upload file on cloudnary
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto"
    });
    //upload is successfully
    // console.log("file has been uploaded", response.url);
     fs.unlinkSync(localFilePath)
    return response;
  } catch (error) {
    fs.unlinkSync(localFilePath) // remove the locally saved temporary file as the upload
    return null;
  }
};

// Upload an image
//  const uploadResult = await cloudinary.uploader
//    .upload(
//        "https://www.bing.com/images/search?q=shoes+images&id=A60EA5A5A434D35EB5973D24DED2F05EF6A60543&FORM=IACFIR", {
//            public_id: 'shoes',
//        }
//    )
//    .catch((error) => {
//        console.log(error);
//    });

// console.log(uploadResult);

export { uploadOncloudinary };
