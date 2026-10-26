/* ============================================================
   Plan tiers + Studio-tool gating. Single source of truth used
   by both the client (lock UI) and the server (enforcement).
   ============================================================ */

// Studio tools included in the FREE plan. Everything else is Pro.
export const FREE_TOOLS = new Set(["mindmap", "flashcards", "quiz", "insights"]);

export const PLAN_RANK = { free: 0, pro: 1, team: 2 };

export function normalizePlan(p) {
  const v = (p || "free").toString().toLowerCase();
  return PLAN_RANK[v] === undefined ? "free" : v;
}

// is a given Studio tool allowed on this plan?
export function toolAllowed(plan, toolKey) {
  if (FREE_TOOLS.has(toolKey)) return true;      // free tools: everyone
  return PLAN_RANK[normalizePlan(plan)] >= 1;    // premium tools: Pro+
}

// notebook cap per plan (Free = 3, paid = unlimited)
export const FREE_NOTEBOOK_LIMIT = 3;
export function notebookLimit(plan) {
  return normalizePlan(plan) === "free" ? FREE_NOTEBOOK_LIMIT : Infinity;
}
