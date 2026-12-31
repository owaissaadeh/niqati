import QRCode from "qrcode";
import type { Program } from "@/lib/program";
import { normalizePhone } from "@/lib/phone";
export type Ev = { id: number; kind: string; delta: number; at: string };
export type C = { id: string; token: string; name: string; phone: string; balance: number; visits: number; rewards: number; events: Ev[] };
const seed: { shop: string; program: Program; customers: C[] } = JSON.parse(document.getElementById("seed")!.textContent!);
const subs = new Set<() => void>();
export const onChange = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const changed = () => subs.forEach((f) => f());
export const db = {
  ...seed, me: seed.customers[0].id,
  join(name: string, phone: string) {
    const id = crypto.randomUUID();
    db.customers.push({ id, token: "demo" + id.replace(/-/g, "").slice(0, 20), name, phone: normalizePhone(phone) ?? "962790000000", balance: 0, visits: 0, rewards: 0, events: [] });
    db.me = id;
  },
};
export const customer = (id: string) => db.customers.find((c) => c.id === id) ?? db.customers[0];
export const qr = (token: string) => QRCode.toString(token, { type: "svg", margin: 1 });
