import { sql } from '@vercel/postgres';

async function migratePerformanceIndexes() {
  console.log('Creating missing performance indexes on Neon DB...');
  const client = await sql.connect();
  try {
    const statements = [
      `CREATE INDEX IF NOT EXISTS idx_line_items_invoice_id ON line_items (invoice_id)`,
      `CREATE INDEX IF NOT EXISTS idx_invoices_user_issue_date ON invoices (user_id, issue_date DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_invoices_user_status_due ON invoices (user_id, status, due_date)`,
      `CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices (client_id)`,
      `CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses (user_id, date DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_expenses_user_status_method ON expenses (user_id, status, payment_method)`,
      `CREATE INDEX IF NOT EXISTS idx_expense_installments_expense_id ON expense_installments (expense_id)`,
      `CREATE INDEX IF NOT EXISTS idx_card_statements_card_status_due ON card_statements (card_id, status, due_date)`,
      `CREATE INDEX IF NOT EXISTS idx_bank_transfers_from_account ON bank_transfers (from_account_id)`,
      `CREATE INDEX IF NOT EXISTS idx_bank_transfers_to_account ON bank_transfers (to_account_id)`,
      `CREATE INDEX IF NOT EXISTS idx_calendar_events_user_start ON calendar_events (user_id, start_time)`,
    ];

    for (const stmt of statements) {
      await client.query(stmt);
      console.log('✓', stmt.split(' ON ')[0].replace('CREATE INDEX IF NOT EXISTS ', ''));
    }

    console.log('All performance indexes ensured successfully!');
  } catch (err) {
    console.error('Index migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

migratePerformanceIndexes();
