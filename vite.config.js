import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // El chunk del canvas 3D (three + R3F) pesa ~890 kB y se carga de forma diferida,
    // así que el aviso de 500 kB no aplica. Se deja justo por encima para que
    // siga avisando si el chunk crece.
    chunkSizeWarningLimit: 950,
  },
});