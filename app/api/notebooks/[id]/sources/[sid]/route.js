import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET — full text of one source (reconstructed from its chunks, in order)
export async function GET(_req, { params }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id: nbId, sid } = params;

  const { rows: docRows } = await query(
    "select d.id, d.name, d.type from documents d join notebooks n on n.id = d.notebook_id where d.id = $1 and d.notebook_id = $2 and n.user_id = $3",
    [sid, nbId, s.uid]
  );
  if (!docRows.length) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { rows: chunkRows } = await query(
    "select content from chunks where document_id = $1 order by idx",
    [sid]
  );
  const text = chunkRows.map((c) => c.content).join("\n\n");

  return NextResponse.json({ id: docRows[0].id, name: docRows[0].name, type: docRows[0].type, text });
}
