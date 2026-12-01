import { createServer } from "vite";

// Synthetic settings take precedence over shell variables. Disable env files
// so a normal local or hosted project can never be picked up by this server.
const server = await createServer({
  mode: "smoke",
  envFile: false,
  define: {
    "import.meta.env.VITE_FIREBASE_APIKEY": JSON.stringify("smoke-public-key"),
    "import.meta.env.VITE_FIREBASE_AUTHDOMAIN": JSON.stringify("valentines-smoke.invalid"),
    "import.meta.env.VITE_FIREBASE_PROJECTID": JSON.stringify("demo-valentines-gift"),
    "import.meta.env.VITE_FIREBASE_STORAGEBUCKET": JSON.stringify(""),
    "import.meta.env.VITE_FIREBASE_MSID": JSON.stringify(""),
    "import.meta.env.VITE_FIREBASE_APPID": JSON.stringify("1:123:web:smoke"),
    "import.meta.env.VITE_FIREBASE_MEASUREMENTID": JSON.stringify(""),
    "import.meta.env.VITE_CLOUDINARY_CLOUD_NAME": JSON.stringify(""),
    "import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET": JSON.stringify(""),
  },
  server: { host: "127.0.0.1", strictPort: true },
});

await server.listen();
server.printUrls();
server.bindCLIShortcuts({ print: true });
