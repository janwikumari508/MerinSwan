import "dotenv/config";
import app from "./src/app.js";

const port = Number(process.env.PORT) || 5001;

app.listen(port, () => {
  console.log(`MIRENSWAN API listening on http://localhost:${port}`);
});
