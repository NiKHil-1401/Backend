import connectDB from "./db/index.js";
import dotenv  from "dotenv";
import { app } from "./app.js";
dotenv.config({
    path:'./.env'
})

connectDB()

.then(()=>{
        app.on("error",(error)=>{
            console.log("error",error);
            throw error
        })
        app.listen(process.env.PORT || 8000,()=>{
            console.log(`mongoDB is connect : {process.env.PORT}`)
        })
        })
    . catch ((error)=>{
        console.log("Mongo db connection failed !!!",error)
    } )


// const app = express()

// ;(async () =>{
//     try {
//         await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
//         app.on("error",(error)=>{
//             console.log("ERROR",error);
//             throw error
//         })

//         app.listen(process.env.PORT,()=>{
//             console.log(`App is listening on port ${process.env.PORT}`);
//         })

//     } catch (error) {
//         console.log("error :",error)
//         throw error
//     }
// })