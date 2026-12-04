import { sql } from '@vercel/postgres';

async function main() {
  await sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS monthly_spending_limit NUMERIC(14, 2) DEFAULT 0
  `;
  const cols = await sql`
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_name = 'users'
    ORDER BY ordinal_position
  `;
  console.log('Users columns:', cols.rows.map((r) => `${r.column_name}:${r.data_type}`).join(', '));
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
