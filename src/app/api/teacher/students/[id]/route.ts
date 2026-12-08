import type { NextRequest } from "next/server";
import { isTeacher } from "@/lib/server/auth";
import { getStore } from "@/lib/server/db";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/teacher/students/[id]">) {
  if (!isTeacher(req)) return Response.json({ error: "Ruxsat yo‘q" }, { status: 401 });
  const id = Number((await ctx.params).id);
  if (!Number.isSafeInteger(id)) return Response.json({ error: "Noto‘g‘ri ID" }, { status: 400 });

  try {
    const { student, attempts } = await getStore().student(id);
    if (!student) return Response.json({ error: "Topilmadi" }, { status: 404 });
    return Response.json({ student, attempts });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Ma’lumotlar bazasi xatosi" }, { status: 500 });
  }
}
