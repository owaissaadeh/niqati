/** كلمة سر مؤقتة لصاحب محل نسي كلمته، بعد ما تتأكد من هويته: npm run reset-password -- <email> */
import { randomBytes } from "node:crypto";
import { q } from "../lib/db";
import { hashPassword } from "../lib/password";
const email = process.argv[2]?.trim().toLowerCase();
const temp = randomBytes(9).toString("base64url");
const [u] = email ? await q("update users set pass_hash=$2 where email=$1 returning id, name", [email, await hashPassword(temp)]) : [];
if (u) await q("delete from sessions where user_id=$1", [u.id]);
console.log(u ? `${u.name}: كلمة السر المؤقتة ${temp}` : "ما في حساب بهالإيميل");
process.exit(u ? 0 : 1);
