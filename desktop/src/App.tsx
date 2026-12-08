import { useEffect, useState } from "react";
import { Shell } from "./components/Shell";
import type { PageId } from "./components/Sidebar";
import { About } from "./pages/About";
import { Dashboard } from "./pages/Dashboard";
import { Logs } from "./pages/Logs";
import { SettingsPage } from "./pages/SettingsPage";
import { UsbCreator } from "./pages/UsbCreator";
import { UsbInformation } from "./pages/UsbInformation";

export default function App() {
  const [page, setPage] = useState<PageId>("dashboard");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page]);

  return (
    <Shell page={page} onNavigate={setPage}>
      {page === "dashboard" && <Dashboard onNavigate={setPage} />}
      {page === "creator" && <UsbCreator />}
      {page === "devices" && <UsbInformation onNavigate={setPage} />}
      {page === "settings" && <SettingsPage />}
      {page === "logs" && <Logs />}
      {page === "about" && <About />}
    </Shell>
  );
}
