/* Shared template metadata (used by both the client and the API route). */

export const TEMPLATES = [
  { key: "annual", icon: "ti-report-money", title: "Annual Report Analysis", desc: "Extract revenue, margins, risks & outlook from 10-Ks and annual reports.", cover: "primary" },
  { key: "contract", icon: "ti-file-certificate", title: "Contract Review", desc: "Surface obligations, dates, liabilities and unusual clauses.", cover: "info" },
  { key: "diligence", icon: "ti-checkup-list", title: "Financial Due Diligence", desc: "Compare statements across periods and flag anomalies.", cover: "success" },
  { key: "research", icon: "ti-microscope", title: "Research Assistant", desc: "Synthesize findings across papers with grounded citations.", cover: "purple" },
  { key: "meeting", icon: "ti-notes", title: "Meeting & Notes", desc: "Turn transcripts and notes into summaries and action items.", cover: "teal" },
  { key: "blank", icon: "ti-plus", title: "Blank notebook", desc: "Start from scratch with an empty notebook.", cover: "secondary" },
];

const COVERS = ["primary", "info", "success", "secondary", "purple", "teal"];

export function templateDefaults(templateKey, count = 0) {
  const tpl = TEMPLATES.find((t) => t.key === templateKey);
  return {
    title: tpl && tpl.key !== "blank" ? tpl.title : "Untitled notebook",
    template: templateKey || "blank",
    cover: tpl?.cover || COVERS[count % COVERS.length],
  };
}
