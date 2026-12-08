import type { Metadata } from "next";
import { TeacherDashboard } from "@/components/teacher-dashboard";

export const metadata: Metadata = { title: "O‘qituvchi paneli — Vocabulary" };

export default function Page() {
  return <TeacherDashboard />;
}
