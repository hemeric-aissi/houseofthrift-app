import { fileURLToPath } from "node:url";

export default {
  test: { environment: "node", include: ["src/**/*.test.ts", "tests/**/*.test.ts"] },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
};
