import { createApp } from "./app";
import { env } from "./config/env";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`AeroTiket Backend berjalan di http://localhost:${env.PORT}`);
  console.log(`Swagger UI tersedia di http://localhost:${env.PORT}/api-docs`);
});
