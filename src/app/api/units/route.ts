import { connection } from "next/server";
import { getStore } from "@/lib/server/db";

/** Ochiq unitlar ro'yxati (maxfiy emas, kirish talab qilinmaydi). */
export async function GET() {
  await connection(); // har so'rovda yangidan o'qiladi, build paytida emas
  try {
    return Response.json({ unlocked: await getStore().getUnlocked() });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Ma’lumotlar bazasi xatosi" }, { status: 500 });
  }
}
