require("dotenv").config();

const { Client } = require("pg");

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

async function main() {
  await client.connect();

  const result = await client.query(
    `
    SELECT
      migration_name,
      checksum,
      finished_at,
      rolled_back_at
    FROM "_prisma_migrations"
    WHERE migration_name = $1
    `,
    ["20260731101258_cadastra_empresas_e_vincula_dados_atuais"]
  );

  console.log(result.rows);

  await client.end();
}

main().catch(async (error) => {
  console.error(error);

  try {
    await client.end();
  } catch {}
});