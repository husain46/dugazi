import type { TurnData } from "@/components/product/Turntable";
import { publicJson } from "@/lib/assets";
import Lab from "./Lab";

export const metadata = { title: "Lab — DUGAZI", robots: { index: false, follow: false } };

/** Hidden component review page (not linked anywhere). */
export default function LabPage() {
  return <Lab turns={publicJson<Record<string, TurnData>>("/assets/turntable/turntable.json", {})} />;
}
