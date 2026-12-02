import { EditorView } from "@/components/application/EditorView";

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditorView id={id} />;
}
