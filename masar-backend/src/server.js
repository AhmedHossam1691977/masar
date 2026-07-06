import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import hpp from "hpp";
import helmet from "helmet";
import { xss } from "express-xss-sanitizer";
import { connectDB } from "../database/database.connection.js";
import { errorHandling } from "./middleware/globalErrorHandler.js";

dotenv.config({ quiet: true });

const app = express();
const port = process.env.PORT || 5050;

app.use(express.json());
app.use(cors());
app.use(hpp());
app.use(helmet());
app.use(xss());

app.get("/", (req, res) => res.send("Hello World!"));

app.use(errorHandling.handleError.bind(errorHandling));

connectDB().then(() => {
  app.listen(port, () => console.log(`Server is running on port ${port}`));
});

export default app;
