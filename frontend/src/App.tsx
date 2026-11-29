import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

import { AppSettingsProvider } from "@/contexts/AppSettingsContext";
import "@/i18n";
import { AppRouter } from "@/routes/AppRouter";

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppSettingsProvider>
        <AppRouter />
        <Toaster position="top-right" richColors closeButton />
      </AppSettingsProvider>
    </MotionConfig>
  );
}

export default App;
