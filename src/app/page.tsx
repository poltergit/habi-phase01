import { AppShell } from "@/components/application/EditorShell";
import { ProjectBrowser } from "@/components/application/ProjectBrowser";

export default function Home() {
  return (
    <AppShell status="Project browser">
      <ProjectBrowser />
    </AppShell>
  );
}
