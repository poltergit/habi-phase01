import { AppShell } from "@/components/application/EditorShell";
import { ImageLabWorkspace } from "@/components/image-lab/ImageLabWorkspace";

export default function ImageLabPage() {
  return (
    <AppShell status="Image Lab · Local-first image analysis">
      <ImageLabWorkspace />
    </AppShell>
  );
}
