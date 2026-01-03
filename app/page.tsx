import StationAssignmentTool from "@/components/station-assignment";
import { ThemeToggle } from "@/components/theme-toggle"; // We will create this below
import VpatProcessor from "@/components/vpat-processor";

export default function Page() {
  return (
    <main className="relative">
      {/* Floating Theme Toggle */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <StationAssignmentTool />
      <VpatProcessor />
    </main>
  );
}
