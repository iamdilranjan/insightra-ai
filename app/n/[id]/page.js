import Notebook from "@/components/Notebook";

export default function NotebookPage({ params }) {
  return <Notebook notebookId={params.id} />;
}
