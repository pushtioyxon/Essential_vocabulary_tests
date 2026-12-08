import type { NextRequest } from "next/server";
import { hasTeacherCookie, isTeacher } from "@/lib/server/auth";
import { teacherOverview } from "@/lib/server/overview";

export async function GET(req: NextRequest) {
  if (!isTeacher(req)) return Response.json({ error: "Ruxsat yo‘q" }, { status: 401 });
  try {
    return Response.json({ ...(await teacherOverview()), viaPassword: hasTeacherCookie(req) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Ma’lumotlar bazasi xatosi" }, { status: 500 });
  }
}
