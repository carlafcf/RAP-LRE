import "dotenv/config";
import { db } from "../src/lib/db";

/** Torna administrador o usuário com o e-mail informado: npm run admin -- email@exemplo.com */
async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Informe o e-mail: npm run admin -- email@exemplo.com");
  const u = await db.user.update({ where: { email }, data: { papel: "ADMIN" } }).catch(() => null);
  if (!u) throw new Error(`Nenhum usuário com o e-mail ${email}. Crie a conta no sistema primeiro.`);
  console.log(`${u.name} agora é administrador.`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
