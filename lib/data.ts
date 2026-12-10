import { sql } from '@vercel/postgres';
import { unstable_cacheLife as cacheLife, unstable_cacheTag as cacheTag } from 'next/cache';
import { resolveUserId } from './auth-guard';
import { signInvoiceToken } from './invoice-token';
import { CACHE_TAGS } from './cache-tags';
import { BankAccount, Card, Category, Client, ClientWithStats, Company, Expense, ExpenseWithVendor, ExpenseTemplateWithDetails, Invoice, InvoiceWithClient, Vendor, DashboardPredictiveStatus, CardWithStatement, CalendarEvent } from './definitions';

const ITEMS_PER_PAGE = 6;
const ITEMS_PER_PAGE_EXPENSES = 5;

// --- INVOICE & COMPANY FUNCTIONS ---

async function getCachedCompanies(uid: string): Promise<Company[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.companies(uid));
  const data = await sql<Company>`
    SELECT id, user_id, name, address, email, phone, tax_id, image_url, is_default
    FROM companies
    WHERE user_id = ${uid}
    ORDER BY is_default DESC, created_at ASC
  `;
  return data.rows;
}

export interface UserSettings {
  id: string;
  name: string | null;
  email: string;
  image_url: string | null;
  default_currency: 'ARS' | 'USD';
  monthly_income_goal: number;
  monthly_spending_limit: number;
}

async function getCachedUserSettings(uid: string): Promise<UserSettings | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid));
  const data = await sql`
    SELECT
      id,
      name,
      email,
      image_url,
      COALESCE(default_currency, 'ARS') AS default_currency,
      COALESCE(monthly_income_goal, 0) AS monthly_income_goal,
      COALESCE(monthly_spending_limit, 0) AS monthly_spending_limit
    FROM users
    WHERE id = ${uid}
    LIMIT 1
  `;
  if (data.rows.length === 0) return null;
  const r = data.rows[0];
  return {
    id: String(r.id),
    name: r.name ? String(r.name) : null,
    email: String(r.email),
    image_url: r.image_url ? String(r.image_url) : null,
    default_currency: r.default_currency === 'USD' ? 'USD' : 'ARS',
    monthly_income_goal: Number(r.monthly_income_goal ?? 0),
    monthly_spending_limit: Number(r.monthly_spending_limit ?? 0),
  };
}

export async function fetchUserSettings(userId?: string): Promise<UserSettings | null> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedUserSettings(uid);
  } catch (error) {
    console.error('Database Error in fetchUserSettings:', error);
    return null;
  }
}

export async function fetchCompanies(userId?: string): Promise<Company[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedCompanies(uid);
  } catch (err) {
    console.error('Database Error in fetchCompanies:', err);
    return [];
  }
}

async function getCachedClients(uid: string): Promise<Client[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.clients(uid));
  const data = await sql<Client>`
    SELECT id, name, email, brand, phone, image_url FROM clients WHERE user_id = ${uid} ORDER BY name ASC
  `;
  return data.rows;
}

export async function fetchClients(userId?: string): Promise<Client[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedClients(uid);
  } catch (err) {
    console.error('Database Error:', err);
    throw new Error('Failed to fetch all clients.');
  }
}

export async function fetchClientById(id: string, userId?: string): Promise<Client | undefined> {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql<Client>`SELECT id, name, email, brand, phone, image_url FROM clients WHERE id = ${id} AND user_id = ${uid}`;
    return data.rows[0];
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch client.');
  }
}

export async function fetchNextInvoiceNumber(userId?: string): Promise<number> {
  const uid = await resolveUserId(userId);
  try {
    const result = await sql`SELECT MAX(invoice_number) as max FROM invoices WHERE user_id = ${uid};`;
    return (result.rows[0].max ?? 0) + 1;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch next invoice number.');
  }
}

export async function fetchFilteredInvoices(
  query: string,
  currentPage: number,
  year?: number,
  month?: number,
  status: string = '',
  userId?: string
): Promise<InvoiceWithClient[]> {
  const uid = await resolveUserId(userId);
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;
  const searchQuery = `%${query}%`;

  try {
    const whereConditions = [
      `invoices.user_id = $1`,
      `(clients.name ILIKE $2 OR clients.email ILIKE $2 OR clients.brand ILIKE $2)`
    ];
    const params: unknown[] = [uid, searchQuery];

    if (year && month) {
      params.push(year);
      whereConditions.push(`EXTRACT(YEAR FROM invoices.issue_date) = $${params.length}`);
      params.push(month);
      whereConditions.push(`EXTRACT(MONTH FROM invoices.issue_date) = $${params.length}`);
    }

    // Filtro de estado contemplando vencimiento dinámico
    if (status) {
      if (status.toLowerCase() === 'vencido') {
        whereConditions.push(`(invoices.status = 'vencido' OR (invoices.status = 'pendiente' AND invoices.due_date < CURRENT_DATE))`);
      } else if (status.toLowerCase() === 'pendiente') {
        whereConditions.push(`(invoices.status = 'pendiente' AND invoices.due_date >= CURRENT_DATE)`);
      } else if (status.toLowerCase() === 'facturado') {
        whereConditions.push(`LOWER(invoices.status) IN ('facturado', 'paid', 'pagado', 'cobrado')`);
      } else {
        params.push(status);
        whereConditions.push(`invoices.status ILIKE $${params.length}`);
      }
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const fullQuery = `
      SELECT
        invoices.id,
        invoices.amount,
        invoices.issue_date,
        invoices.due_date,
        invoices.currency,
        clients.id AS client_id,
        clients.name,
        clients.email,
        clients.brand,
        clients.phone,
        clients.image_url,
        CASE
          WHEN invoices.status = 'pendiente' AND invoices.due_date < CURRENT_DATE THEN 'vencido'
          ELSE invoices.status
        END AS status
      FROM invoices
      JOIN clients ON invoices.client_id = clients.id
      ${whereClause}
      ORDER BY
        CASE
          WHEN invoices.status = 'vencido' OR (invoices.status = 'pendiente' AND invoices.due_date < CURRENT_DATE) THEN 0
          WHEN invoices.status = 'pendiente' THEN 1
          ELSE 2
        END ASC,
        invoices.issue_date DESC
      LIMIT ${ITEMS_PER_PAGE} OFFSET ${offset}
    `;

    const data = await sql.query(fullQuery, params);

    return data.rows.map((invoice) => ({
      id: invoice.id,
      public_token: signInvoiceToken(String(invoice.id)),
      client_id: invoice.client_id,
      name: invoice.name,
      email: invoice.email,
      brand: invoice.brand,
      phone: invoice.phone,
      image_url: invoice.image_url,
      amount: Number(invoice.amount) / 100,
      issue_date: new Date(invoice.issue_date),
      due_date: new Date(invoice.due_date),
      status: invoice.status,
      currency: invoice.currency,
    })) as InvoiceWithClient[];
  } catch (error) {
    console.error('Database Error in fetchFilteredInvoices:', error);
    throw new Error('Failed to fetch invoices.');
  }
}

export async function fetchInvoicesPages(
  query: string,
  year?: number,
  month?: number,
  status: string = '',
  userId?: string
) {
  const uid = await resolveUserId(userId);
  const searchQuery = `%${query}%`;

  try {
    const whereConditions = [
      `invoices.user_id = $1`,
      `(clients.name ILIKE $2 OR clients.email ILIKE $2 OR clients.brand ILIKE $2)`
    ];
    const params: unknown[] = [uid, searchQuery];

    if (year && month) {
      params.push(year);
      whereConditions.push(`EXTRACT(YEAR FROM invoices.issue_date) = $${params.length}`);
      params.push(month);
      whereConditions.push(`EXTRACT(MONTH FROM invoices.issue_date) = $${params.length}`);
    }

    if (status) {
      if (status.toLowerCase() === 'vencido') {
        whereConditions.push(`(invoices.status = 'vencido' OR (invoices.status = 'pendiente' AND invoices.due_date < CURRENT_DATE))`);
      } else if (status.toLowerCase() === 'pendiente') {
        whereConditions.push(`(invoices.status = 'pendiente' AND invoices.due_date >= CURRENT_DATE)`);
      } else if (status.toLowerCase() === 'facturado') {
        whereConditions.push(`LOWER(invoices.status) IN ('facturado', 'paid', 'pagado', 'cobrado')`);
      } else {
        params.push(status);
        whereConditions.push(`invoices.status ILIKE $${params.length}`);
      }
    }

    const countQuery = `
      SELECT COUNT(*) 
      FROM invoices 
      JOIN clients ON invoices.client_id = clients.id 
      WHERE ${whereConditions.join(' AND ')}
    `;

    const count = await sql.query(countQuery, params);
    return Math.ceil(Number(count.rows[0].count) / ITEMS_PER_PAGE);
  } catch (error) {
    console.error('Database Error in fetchInvoicesPages:', error);
    throw new Error('Failed to fetch total number of invoices.');
  }
}

export async function fetchInvoiceById(id: string, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const invoiceData = await sql`
      SELECT
        invoices.*,
        clients.name,
        clients.email,
        comp.id AS comp_id,
        comp.name AS comp_name,
        comp.address AS comp_address,
        comp.email AS comp_email,
        comp.phone AS comp_phone,
        comp.tax_id AS comp_tax_id,
        comp.image_url AS comp_image_url,
        comp.is_default AS comp_is_default
      FROM invoices
      JOIN clients ON invoices.client_id = clients.id
      LEFT JOIN companies comp ON invoices.company_id = comp.id
      WHERE invoices.id = ${id} AND invoices.user_id = ${uid};
    `;
    const itemsData = await sql`
      SELECT li.* 
      FROM line_items li
      JOIN invoices inv ON li.invoice_id = inv.id
      WHERE li.invoice_id = ${id} AND inv.user_id = ${uid}
    `;

    if (invoiceData.rows.length === 0) return null;

    const invoice = invoiceData.rows[0];
    const lineItems = itemsData.rows;

    // Fallback to user's default company if invoice has no explicit company_id
    let company: Company | null = null;
    if (invoice.comp_id) {
      company = {
        id: invoice.comp_id,
        name: invoice.comp_name,
        address: invoice.comp_address,
        email: invoice.comp_email,
        phone: invoice.comp_phone,
        tax_id: invoice.comp_tax_id,
        image_url: invoice.comp_image_url,
        is_default: Boolean(invoice.comp_is_default),
      };
    } else {
      const defaultCompRes = await sql<Company>`
        SELECT id, user_id, name, address, email, phone, tax_id, image_url, is_default
        FROM companies
        WHERE user_id = ${uid}
        ORDER BY is_default DESC, created_at ASC
        LIMIT 1
      `;
      if (defaultCompRes.rows[0]) {
        company = defaultCompRes.rows[0];
      }
    }

    const dueDate = new Date(invoice.due_date);
    let finalStatus = invoice.status;
    if (['pendiente', 'Pendiente'].includes(invoice.status) && dueDate < new Date(new Date().setHours(0, 0, 0, 0))) {
      finalStatus = 'Vencido';
    }

    const processedLineItems = lineItems.map((item) => ({
      ...item,
      unit_price: item.unit_price / 100,
    }));

    return {
      id: invoice.id,
      company_id: invoice.company_id || company?.id || null,
      client_id: invoice.client_id,
      invoice_number: invoice.invoice_number,
      amount: invoice.amount / 100,
      currency: invoice.currency,
      discount: invoice.discount,
      status: finalStatus,
      issue_date: new Date(invoice.issue_date),
      due_date: dueDate,
      line_items: processedLineItems,
      client: { id: invoice.client_id, name: invoice.name, email: invoice.email },
      company,
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch invoice.');
  }
}

export async function fetchGlobalOverdueStats(userId?: string): Promise<{ amount: number; count: number }> {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
        SELECT COALESCE(SUM(amount), 0) as total_amount, COUNT(*) as total_count 
        FROM invoices 
        WHERE user_id = ${uid} AND (status = 'vencido' OR (status = 'pendiente' AND due_date < NOW()))
      `;
    return {
      amount: Number(data.rows[0].total_amount) / 100,
      count: Number(data.rows[0].total_count) || 0
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch global overdue stats.');
  }
}

async function getCachedVendors(): Promise<Vendor[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalogs);
  const data = await sql<Vendor>`SELECT id, name FROM vendors ORDER BY name ASC`;
  return data.rows;
}

export async function fetchVendors(): Promise<Vendor[]> {
  try {
    return await getCachedVendors();
  } catch (err) {
    console.error('Database Error:', err);
    throw new Error('Failed to fetch all vendors.');
  }
}

async function getCachedInvoiceStats(uid: string, year: number, month: number) {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.invoices(uid));
  const data = await sql`
    SELECT
      COUNT(*) FILTER (WHERE EXTRACT(YEAR FROM issue_date) = ${year} AND EXTRACT(MONTH FROM issue_date) = ${month}) AS total_count,
      COALESCE(SUM(amount) FILTER (WHERE EXTRACT(YEAR FROM issue_date) = ${year} AND EXTRACT(MONTH FROM issue_date) = ${month}), 0) AS total_amount,
      COUNT(*) FILTER (
        WHERE LOWER(status) IN ('facturado', 'paid', 'pagado', 'cobrado')
          AND EXTRACT(YEAR FROM COALESCE(paid_at, issue_date)) = ${year}
          AND EXTRACT(MONTH FROM COALESCE(paid_at, issue_date)) = ${month}
      ) AS facturado_count,
      COALESCE(SUM(amount) FILTER (
        WHERE LOWER(status) IN ('facturado', 'paid', 'pagado', 'cobrado')
          AND EXTRACT(YEAR FROM COALESCE(paid_at, issue_date)) = ${year}
          AND EXTRACT(MONTH FROM COALESCE(paid_at, issue_date)) = ${month}
      ), 0) AS facturado_amount,
      COUNT(*) FILTER (WHERE status = 'pendiente' AND due_date >= CURRENT_DATE AND EXTRACT(YEAR FROM issue_date) = ${year} AND EXTRACT(MONTH FROM issue_date) = ${month}) AS pendiente_count,
      COALESCE(SUM(amount) FILTER (WHERE status = 'pendiente' AND due_date >= CURRENT_DATE AND EXTRACT(YEAR FROM issue_date) = ${year} AND EXTRACT(MONTH FROM issue_date) = ${month}), 0) AS pendiente_amount,
      COUNT(*) FILTER (WHERE (status = 'vencido' OR (status = 'pendiente' AND due_date < CURRENT_DATE)) AND EXTRACT(YEAR FROM issue_date) = ${year} AND EXTRACT(MONTH FROM issue_date) = ${month}) AS vencido_count,
      COALESCE(SUM(amount) FILTER (WHERE (status = 'vencido' OR (status = 'pendiente' AND due_date < CURRENT_DATE)) AND EXTRACT(YEAR FROM issue_date) = ${year} AND EXTRACT(MONTH FROM issue_date) = ${month}), 0) AS vencido_amount
    FROM invoices
    WHERE user_id = ${uid}
  `;

  const stats = data.rows[0];
  return {
    totalCount: Number(stats.total_count ?? 0),
    totalAmount: Number(stats.total_amount ?? 0) / 100,
    facturadoCount: Number(stats.facturado_count ?? 0),
    facturadoAmount: Number(stats.facturado_amount ?? 0) / 100,
    pendienteCount: Number(stats.pendiente_count ?? 0),
    pendienteAmount: Number(stats.pendiente_amount ?? 0) / 100,
    vencidoCount: Number(stats.vencido_count ?? 0),
    vencidoAmount: Number(stats.vencido_amount ?? 0) / 100,
  };
}

export async function fetchInvoiceStats(year: number, month: number, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedInvoiceStats(uid, year, month);
  } catch (error) {
    console.error('Database Error in fetchInvoiceStats:', error);
    throw new Error('Failed to fetch invoice stats.');
  }
}

async function getCachedGlobalInvoiceKpis(uid: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.invoices(uid));
  const data = await sql`
    SELECT
      COUNT(*) AS total_count,
      COALESCE(SUM(amount), 0) AS total_amount,
      COUNT(*) FILTER (WHERE status = 'facturado') AS facturado_count,
      COALESCE(SUM(amount) FILTER (WHERE status = 'facturado'), 0) AS facturado_amount,
      COUNT(*) FILTER (WHERE status = 'pendiente' AND due_date >= CURRENT_DATE) AS pendiente_count,
      COALESCE(SUM(amount) FILTER (WHERE status = 'pendiente' AND due_date >= CURRENT_DATE), 0) AS pendiente_amount,
      COUNT(*) FILTER (WHERE status = 'vencido' OR (status = 'pendiente' AND due_date < CURRENT_DATE)) AS vencido_count,
      COALESCE(SUM(amount) FILTER (WHERE status = 'vencido' OR (status = 'pendiente' AND due_date < CURRENT_DATE)), 0) AS vencido_amount
    FROM invoices
    WHERE user_id = ${uid}
  `;

  const stats = data.rows[0];
  return {
    totalCount: Number(stats.total_count ?? 0),
    totalAmount: Number(stats.total_amount ?? 0) / 100,
    facturadoCount: Number(stats.facturado_count ?? 0),
    facturadoAmount: Number(stats.facturado_amount ?? 0) / 100,
    pendienteCount: Number(stats.pendiente_count ?? 0),
    pendienteAmount: Number(stats.pendiente_amount ?? 0) / 100,
    vencidoCount: Number(stats.vencido_count ?? 0),
    vencidoAmount: Number(stats.vencido_amount ?? 0) / 100,
  };
}

export async function fetchGlobalInvoiceKpis(userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedGlobalInvoiceKpis(uid);
  } catch (error) {
    console.error('Database Error in fetchGlobalInvoiceKpis:', error);
    throw new Error('Failed to fetch global invoice KPIs.');
  }
}

async function getCachedClientsWithStats(uid: string): Promise<ClientWithStats[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.clients(uid), CACHE_TAGS.invoices(uid));
  const data = await sql`
      SELECT 
        clients.id, 
        clients.name, 
        clients.brand, 
        clients.email, 
        clients.phone, 
        clients.image_url,
        COUNT(invoices.id) AS total_invoices,
        COUNT(CASE WHEN invoices.status = 'vencido' OR (invoices.status = 'pendiente' AND invoices.due_date < CURRENT_DATE) THEN 1 END) AS overdue_invoices,
        COUNT(CASE WHEN invoices.status = 'pendiente' AND invoices.due_date >= CURRENT_DATE THEN 1 END) AS pending_invoices,
        COUNT(CASE WHEN invoices.status = 'facturado' THEN 1 END) AS paid_invoices,
        COALESCE(SUM(CASE WHEN invoices.status = 'facturado' THEN invoices.amount ELSE 0 END), 0) / 100.0 AS total_revenue,
        COALESCE(SUM(invoices.amount), 0) / 100.0 AS total_billed,
        COALESCE(SUM(CASE WHEN invoices.status = 'pendiente' AND invoices.due_date >= CURRENT_DATE THEN invoices.amount ELSE 0 END), 0) / 100.0 AS pending_amount,
        COALESCE(SUM(CASE WHEN invoices.status = 'vencido' OR (invoices.status = 'pendiente' AND invoices.due_date < CURRENT_DATE) THEN invoices.amount ELSE 0 END), 0) / 100.0 AS overdue_amount,
        MAX(invoices.issue_date) AS last_invoice_date
      FROM clients 
      LEFT JOIN invoices ON clients.id = invoices.client_id AND invoices.user_id = ${uid}
      WHERE clients.user_id = ${uid}
      GROUP BY clients.id, clients.name, clients.brand, clients.email, clients.phone, clients.image_url
      ORDER BY clients.name ASC
    `;
  return data.rows.map(client => ({
    id: client.id,
    name: client.name,
    brand: client.brand || '',
    email: client.email || null,
    phone: client.phone || null,
    image_url: client.image_url || null,
    total_invoices: Number(client.total_invoices),
    overdue_invoices: Number(client.overdue_invoices),
    pending_invoices: Number(client.pending_invoices),
    paid_invoices: Number(client.paid_invoices || 0),
    total_revenue: Number(client.total_revenue),
    total_billed: Number(client.total_billed),
    pending_amount: Number(client.pending_amount),
    overdue_amount: Number(client.overdue_amount),
    last_invoice_date: client.last_invoice_date ? new Date(client.last_invoice_date) : null,
  })) as ClientWithStats[];
}

export async function fetchClientsWithStats(userId?: string): Promise<ClientWithStats[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedClientsWithStats(uid);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch clients with stats.');
  }
}

export async function fetchClientDetailsById(id: string, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const [clientData, invoicesData] = await Promise.all([
      sql`
        SELECT 
          c.*,
          COUNT(i.id) as total_invoices,
          COUNT(CASE WHEN i.status = 'vencido' OR (i.status = 'pendiente' AND i.due_date < CURRENT_DATE) THEN 1 END) as overdue_invoices,
          COUNT(CASE WHEN i.status = 'pendiente' AND i.due_date >= CURRENT_DATE THEN 1 END) as pending_invoices,
          COUNT(CASE WHEN i.status = 'facturado' THEN 1 END) as paid_invoices,
          COALESCE(SUM(CASE WHEN i.status = 'facturado' THEN i.amount ELSE 0 END), 0) / 100.0 as total_revenue,
          COALESCE(SUM(i.amount), 0) / 100.0 as total_billed,
          COALESCE(SUM(CASE WHEN i.status = 'pendiente' AND i.due_date >= CURRENT_DATE THEN i.amount ELSE 0 END), 0) / 100.0 as pending_amount,
          COALESCE(SUM(CASE WHEN i.status = 'vencido' OR (i.status = 'pendiente' AND i.due_date < CURRENT_DATE) THEN i.amount ELSE 0 END), 0) / 100.0 as overdue_amount
        FROM clients c
        LEFT JOIN invoices i ON c.id = i.client_id AND i.user_id = ${uid}
        WHERE c.id = ${id} AND c.user_id = ${uid}
        GROUP BY c.id
      `,
      sql<Invoice>`
        SELECT 
          id,
          client_id,
          invoice_number,
          amount,
          currency,
          discount,
          CASE 
            WHEN status = 'pendiente' AND due_date < CURRENT_DATE THEN 'vencido'
            ELSE status 
          END as status,
          issue_date,
          due_date
        FROM invoices 
        WHERE client_id = ${id} AND user_id = ${uid}
        ORDER BY issue_date DESC
      `,
    ]);

    if (clientData.rows.length === 0) {
      return null;
    }

    const client = clientData.rows[0];
    const invoices = invoicesData.rows.map(invoice => ({
      ...invoice,
      amount: Number(invoice.amount) / 100.0,
      issue_date: new Date(invoice.issue_date),
      due_date: new Date(invoice.due_date)
    }));

    // Ensure types match ClientWithStats
    const clientWithStats: ClientWithStats = {
      id: client.id,
      name: client.name,
      email: client.email || null,
      phone: client.phone || null,
      brand: client.brand || '',
      image_url: client.image_url || null,
      total_invoices: Number(client.total_invoices),
      overdue_invoices: Number(client.overdue_invoices),
      pending_invoices: Number(client.pending_invoices),
      paid_invoices: Number(client.paid_invoices || 0),
      total_revenue: Number(client.total_revenue),
      total_billed: Number(client.total_billed),
      pending_amount: Number(client.pending_amount),
      overdue_amount: Number(client.overdue_amount),
    };

    return { client: clientWithStats, invoices };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch client details.');
  }
}

export async function fetchClientRevenueHistory(clientId: string, months: number = 12, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', CURRENT_DATE) - (INTERVAL '1 month' * ${months - 1}),
          date_trunc('month', CURRENT_DATE),
          '1 month'::interval
        ) as month_start
      )
      SELECT 
        to_char(m.month_start, 'Mon') as name,
        COALESCE(SUM(i.amount), 0) / 100 as value
      FROM months m
      LEFT JOIN invoices i ON date_trunc('month', i.issue_date) = m.month_start 
        AND i.client_id = ${clientId} 
        AND i.status = 'facturado'
        AND i.user_id = ${uid}
      GROUP BY m.month_start
      ORDER BY m.month_start ASC
    `;
    return data.rows.map(row => ({
      name: row.name,
      value: Number(row.value)
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch client revenue history.');
  }
}

export async function fetchClientCalendarEvents(clientId: string, userId?: string): Promise<CalendarEvent[]> {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql<CalendarEvent>`
      SELECT 
        id,
        user_id,
        title,
        description,
        start_time,
        end_time,
        is_all_day,
        type,
        status,
        related_client_id,
        related_invoice_id,
        created_at
      FROM calendar_events
      WHERE related_client_id = ${clientId} AND user_id = ${uid}
      ORDER BY start_time ASC
    `;

    return data.rows.map(row => ({
      ...row,
      start_time: new Date(row.start_time),
      end_time: new Date(row.end_time),
      created_at: new Date(row.created_at)
    }));
  } catch (error) {
    console.error('Database Error:', error);
    return [];
  }
}

export interface ClientsPortfolioMetrics {
  totalClients: number;
  activeClients: number;
  totalOverdueAmount: number;
  totalPendingAmount: number;
  totalBilledAmount: number;
  arpu: number; // Average Revenue Per Client (o Ticket Promedio)
  portfolioStatusDistribution: {
    name: string;
    value: number;
    count: number;
    color: string;
  }[];
  topClientsByRevenue: {
    id: string;
    name: string;
    brand: string;
    totalRevenue: number;
    pendingAmount: number;
    invoicesCount: number;
  }[];
}

export async function fetchClientsPortfolioMetrics(userId?: string): Promise<ClientsPortfolioMetrics> {
  const uid = await resolveUserId(userId);
  try {
    const clients = await fetchClientsWithStats(uid);

    const totalClients = clients.length;
    // Un cliente se considera activo si tiene facturas emitidas o actividad registrada
    const activeClients = clients.filter(c => c.total_invoices > 0).length;

    const totalOverdueAmount = clients.reduce((sum, c) => sum + (c.overdue_amount || 0), 0);
    const totalPendingAmount = clients.reduce((sum, c) => sum + (c.pending_amount || 0), 0);
    const totalBilledAmount = clients.reduce((sum, c) => sum + (c.total_billed || 0), 0);
    const totalRevenue = clients.reduce((sum, c) => sum + (c.total_revenue || 0), 0);

    // ARPU = Total cobrado / cantidad de clientes activos (o total clientes)
    const arpu = activeClients > 0 ? totalRevenue / activeClients : 0;

    // Clasificación del estado de salud de la cartera
    let upToDateCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    clients.forEach(c => {
      if (c.overdue_invoices > 0 || c.overdue_amount > 0) {
        overdueCount++;
      } else if (c.pending_invoices > 0 || c.pending_amount > 0) {
        pendingCount++;
      } else {
        upToDateCount++;
      }
    });

    const portfolioStatusDistribution = [
      {
        name: "Al Día",
        value: totalClients > 0 ? Math.round((upToDateCount / totalClients) * 100) : 0,
        count: upToDateCount,
        color: "var(--chart-1)",
      },
      {
        name: "Pendiente",
        value: totalClients > 0 ? Math.round((pendingCount / totalClients) * 100) : 0,
        count: pendingCount,
        color: "var(--chart-2)",
      },
      {
        name: "En Mora",
        value: totalClients > 0 ? Math.round((overdueCount / totalClients) * 100) : 0,
        count: overdueCount,
        color: "var(--chart-3)",
      },
    ];

    // Top 5 Clientes por mayor facturación histórica
    const topClientsByRevenue = [...clients]
      .sort((a, b) => (b.total_billed || b.total_revenue) - (a.total_billed || a.total_revenue))
      .slice(0, 5)
      .map(c => ({
        id: c.id,
        name: c.name,
        brand: c.brand || '',
        totalRevenue: c.total_billed > 0 ? c.total_billed : c.total_revenue,
        pendingAmount: c.pending_amount + c.overdue_amount,
        invoicesCount: c.total_invoices,
      }));

    return {
      totalClients,
      activeClients,
      totalOverdueAmount,
      totalPendingAmount,
      totalBilledAmount,
      arpu,
      portfolioStatusDistribution,
      topClientsByRevenue,
    };
  } catch (error) {
    console.error('Database Error in fetchClientsPortfolioMetrics:', error);
    throw new Error('Failed to fetch clients portfolio metrics.');
  }
}

// --- INVOICES ANALYTICS ---

export async function fetchMonthlyIncomeHistory(months: number = 12, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', CURRENT_DATE) - (INTERVAL '1 month' * ${months - 1}),
          date_trunc('month', CURRENT_DATE),
          '1 month'::interval
        ) as month_start
      )
      SELECT 
        to_char(m.month_start, 'Mon') as name,
        EXTRACT(MONTH FROM m.month_start) as month_num,
        COALESCE(SUM(i.amount), 0) / 100 as value
      FROM months m
      LEFT JOIN invoices i ON date_trunc('month', COALESCE(i.paid_at, i.issue_date)) = m.month_start AND LOWER(i.status) IN ('facturado', 'paid', 'pagado', 'cobrado') AND i.user_id = ${uid}
      GROUP BY m.month_start
      ORDER BY m.month_start ASC
    `;
    return data.rows.map(row => ({
      ...row,
      value: Number(row.value)
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch income history.');
  }
}

export async function fetchTopClients(year: number, month: number, limit: number = 5, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT 
        c.name,
        COALESCE(SUM(i.amount), 0) / 100 as value
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      WHERE i.user_id = ${uid}
        AND EXTRACT(YEAR FROM COALESCE(i.paid_at, i.issue_date)) = ${year}
        AND EXTRACT(MONTH FROM COALESCE(i.paid_at, i.issue_date)) = ${month}
        AND LOWER(i.status) IN ('facturado', 'paid', 'pagado', 'cobrado')
      GROUP BY c.name
      ORDER BY value DESC
      LIMIT ${limit}
    `;
    return data.rows;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch top clients.');
  }
}

// Fetches the most recent invoices (Created/Issued) regardless of status
export async function fetchLastIssuedInvoices(limit: number = 5, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT 
        i.id,
        c.name as client_name,
        c.image_url,
        i.amount / 100 as amount,
        i.issue_date,
        i.status
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      WHERE i.user_id = ${uid}
      ORDER BY i.issue_date DESC
      LIMIT ${limit}
    `;
    return data.rows.map(row => ({
      id: row.id,
      client_name: row.client_name,
      image_url: row.image_url,
      status: row.status,
      amount: Number(row.amount),
      issue_date: new Date(row.issue_date)
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch last issued invoices');
  }
}

// --- EXPENSE FUNCTIONS (NEW SCHEMA) ---

async function getCachedExpenseCategories(): Promise<Category[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalogs);
  const data = await sql<Category>`SELECT id, name FROM expense_categories ORDER BY name ASC`;
  return data.rows;
}

export async function fetchExpenseCategories(): Promise<Category[]> {
  try {
    return await getCachedExpenseCategories();
  } catch (err) {
    console.error('Database Error:', err);
    throw new Error('Failed to fetch expense categories.');
  }
}

export async function fetchExpenseById(id: string, userId?: string): Promise<Expense | undefined> {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`SELECT * FROM expenses WHERE id = ${id} AND user_id = ${uid}`;

    if (data.rows.length === 0) return undefined;

    const expenseFromDb = data.rows[0];

    return {
      id: expenseFromDb.id,
      vendor_id: expenseFromDb.vendor_id,
      concept: expenseFromDb.concept,
      category_id: expenseFromDb.category_id,
      amount: expenseFromDb.amount / 100,
      currency: expenseFromDb.currency,
      status: expenseFromDb.status,
      date: new Date(expenseFromDb.date),
      payment_method: expenseFromDb.payment_method,
      card_id: expenseFromDb.card_id,
      template_id: expenseFromDb.template_id,
      description: expenseFromDb.description,
      entity_type: expenseFromDb.entity_type || 'personal',
      period: expenseFromDb.period,
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch expense.');
  }
}
async function getCachedCards(uid: string): Promise<Card[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.cards(uid));
  const data = await sql<Card>`SELECT * FROM cards WHERE user_id = ${uid} ORDER BY name ASC`;
  return data.rows;
}

export async function fetchCards(userId?: string): Promise<Card[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedCards(uid);
  } catch (err) {
    console.error('Database Error:', err);
    throw new Error('Failed to fetch cards.');
  }
}

async function getCachedExpenseStats(uid: string, year: number, month: number) {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.expenses(uid));
  const period = `${year}-${String(month).padStart(2, '0')}`;

  const data = await sql`
    SELECT 
      COALESCE(SUM(amount), 0) AS total_amount,
      COUNT(*) AS total_count,
      COALESCE(SUM(CASE WHEN template_id IS NOT NULL THEN amount ELSE 0 END), 0) AS recurring_amount,
      COALESCE(SUM(CASE WHEN template_id IS NULL THEN amount ELSE 0 END), 0) AS variable_amount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) AS pending_amount,
      COALESCE(SUM(CASE WHEN entity_type = 'business' THEN amount ELSE 0 END), 0) AS business_amount,
      COALESCE(SUM(CASE WHEN entity_type = 'personal' THEN amount ELSE 0 END), 0) AS personal_amount,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_count
    FROM expenses
    WHERE user_id = ${uid}
      AND (period = ${period} 
           OR (period IS NULL AND EXTRACT(YEAR FROM date) = ${year} AND EXTRACT(MONTH FROM date) = ${month}))
  `;

  const stats = data.rows[0];
  return {
    totalAmount: Number(stats.total_amount) / 100,
    totalCount: Number(stats.total_count),
    recurringAmount: Number(stats.recurring_amount) / 100,
    variableAmount: Number(stats.variable_amount) / 100,
    pendingAmount: Number(stats.pending_amount) / 100,
    businessAmount: Number(stats.business_amount) / 100,
    personalAmount: Number(stats.personal_amount) / 100,
    pendingCount: Number(stats.pending_count),
  };
}

export async function fetchExpenseStats(year: number, month: number, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedExpenseStats(uid, year, month);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch expense stats.');
  }
}

export async function fetchExpenseCategoryStats(year: number, month: number, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const period = `${year}-${String(month).padStart(2, '0')}`;

    // Ya no hace falta el UNION con expense_installments
    const data = await sql`
      SELECT 
        COALESCE(ec.name, 'Sin Categoría') AS name, 
        COALESCE(SUM(e.amount), 0) AS total_amount
      FROM expenses e
      LEFT JOIN expense_categories ec ON e.category_id = ec.id
      WHERE e.user_id = ${uid}
        AND (e.period = ${period} 
             OR (e.period IS NULL AND EXTRACT(YEAR FROM e.date) = ${year} AND EXTRACT(MONTH FROM e.date) = ${month}))
      GROUP BY ec.name
      ORDER BY total_amount DESC
    `;

    return data.rows.map(row => ({
      name: row.name,
      value: Number(row.total_amount) / 100,
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch category stats.');
  }
}

export async function fetchMonthlyExpenseHistory(months: number = 6, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    // Genera la serie temporal consultando únicamente la tabla expenses
    const data = await sql`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', CURRENT_DATE) - (INTERVAL '1 month' * ${months - 1}),
          date_trunc('month', CURRENT_DATE),
          '1 month'::interval
        ) AS month_start
      ),
      monthly_totals AS (
        SELECT 
          date_trunc('month', date) AS month_start,
          SUM(amount) AS amount
        FROM expenses
        WHERE user_id = ${uid} AND date >= date_trunc('month', CURRENT_DATE) - (INTERVAL '1 month' * ${months - 1})
        GROUP BY 1
      )
      SELECT 
        to_char(m.month_start, 'Mon') AS name,
        EXTRACT(MONTH FROM m.month_start) AS month_num,
        COALESCE(mt.amount, 0) / 100 AS value
      FROM months m
      LEFT JOIN monthly_totals mt ON m.month_start = mt.month_start
      ORDER BY m.month_start ASC
    `;

    return data.rows.map(row => ({
      ...row,
      value: Number(row.value),
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch expense history.');
  }
}

export async function fetchOverdueInvoices(limit: number = 6, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT 
        i.id,
        c.name as client_name,
        c.image_url,
        i.amount / 100 as amount,
        i.due_date,
        i.issue_date,
        i.status
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      WHERE i.user_id = ${uid} AND ((i.status = 'vencido') OR (i.status = 'pendiente' AND i.due_date < NOW()))
      ORDER BY i.due_date ASC
      LIMIT ${limit}
    `;
    return data.rows.map(row => ({
      id: row.id,
      client_name: row.client_name,
      image_url: row.image_url,
      amount: Number(row.amount),
      due_date: new Date(row.due_date),
      issue_date: new Date(row.issue_date),
      status: row.status
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch overdue invoices');
  }
}

export async function fetchExpensesPages(
  query: string,
  year: number,
  month: number,
  categoryId: string | null,
  status: string | null,
  cardId: string | null = null,
  userId?: string
) {
  const uid = await resolveUserId(userId);
  const searchQuery = `%${query}%`;
  try {
    const queryParams: unknown[] = [year, month, searchQuery, uid];
    let whereClause = `
        WHERE EXTRACT(YEAR FROM expenses.date) = $1 
          AND EXTRACT(MONTH FROM expenses.date) = $2
          AND (expenses.concept ILIKE $3 OR v.name ILIKE $3 OR ec.name ILIKE $3)
          AND expenses.user_id = $4
      `;

    if (categoryId && categoryId !== 'all') {
      queryParams.push(categoryId);
      whereClause += ` AND expenses.category_id = $${queryParams.length}`;
    }
    if (status && status !== 'all') {
      if (status === 'overdue') {
        whereClause += ` AND expenses.status = 'pending' AND expenses.date < CURRENT_DATE`;
      } else {
        queryParams.push(status);
        whereClause += ` AND expenses.status = $${queryParams.length}`;
      }
    }
    if (cardId && cardId !== 'all') {
      queryParams.push(cardId);
      whereClause += ` AND expenses.card_id = $${queryParams.length}`;
    }

    const countData = await sql.query(`
        SELECT COUNT(*) FROM expenses
        LEFT JOIN vendors v ON expenses.vendor_id = v.id 
        LEFT JOIN expense_categories ec ON expenses.category_id = ec.id
        ${whereClause}
      `, queryParams);

    return Math.ceil(Number(countData.rows[0].count) / ITEMS_PER_PAGE_EXPENSES);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch total number of expenses.');
  }
}

export async function fetchFilteredExpenses(
  query: string,
  currentPage: number,
  year: number,
  month: number,
  categoryId: string | null,
  status: string | null,
  cardId: string | null = null,
  userId?: string
): Promise<ExpenseWithVendor[]> {
  const uid = await resolveUserId(userId);
  const offset = (currentPage - 1) * ITEMS_PER_PAGE_EXPENSES;
  const searchQuery = `%${query}%`;

  try {
    const queryParams: unknown[] = [year, month, searchQuery, uid];
    const whereConditions = [
      `EXTRACT(YEAR FROM expenses.date) = $1`,
      `EXTRACT(MONTH FROM expenses.date) = $2`,
      `(expenses.concept ILIKE $3 OR v.name ILIKE $3 OR ec.name ILIKE $3)`,
      `expenses.payment_method != 'credit_card'`,
      `expenses.user_id = $4`
    ];

    if (categoryId && categoryId !== 'all') {
      queryParams.push(categoryId);
      whereConditions.push(`expenses.category_id = $${queryParams.length}`);
    }

    if (status && status !== 'all') {
      if (status === 'overdue') {
        whereConditions.push(`expenses.status = 'pending' AND expenses.date < CURRENT_DATE`);
      } else {
        queryParams.push(status);
        whereConditions.push(`expenses.status = $${queryParams.length}`);
      }
    }

    if (cardId && cardId !== 'all') {
      queryParams.push(cardId);
      whereConditions.push(`expenses.card_id = $${queryParams.length}`);
    }

    const whereClause = 'WHERE ' + whereConditions.join(' AND ');

    let queryStr = `
        SELECT
          expenses.id::text AS id,
          expenses.concept,
          expenses.amount,
          expenses.currency,
          expenses.status::text AS status,
          expenses.date,
          expenses.payment_method::text AS payment_method,
          expenses.category_id,
          expenses.vendor_id,
          expenses.template_id,
          expenses.description,
          COALESCE(expenses.entity_type, 'personal')::text AS entity_type,
          COALESCE(expenses.period, '')::text AS period,
          v.name AS vendor_name,
          ec.name AS category_name,
          (SELECT COUNT(*) FROM expense_installments WHERE expense_id = expenses.id) as total_installments
        FROM expenses
        LEFT JOIN vendors v ON expenses.vendor_id = v.id
        LEFT JOIN expense_categories ec ON expenses.category_id = ec.id
        ${whereClause}
    `;

    // AGREGAR UNION PARA RESÚMENES O DETALLE DE TARJETA
    if (cardId && cardId !== 'all') {
      // CASE A: DRILL-DOWN (Detail View) - Individual INSTALLMENTS
      let installWhere = `
          WHERE e.card_id = $${queryParams.length} 
            AND EXTRACT(YEAR FROM ei.due_date) = $1
            AND EXTRACT(MONTH FROM ei.due_date) = $2
            AND (e.concept ILIKE $3 OR v.name ILIKE $3 OR ec.name ILIKE $3)
            AND e.user_id = $4
      `;

      if (status && status !== 'all') {
        if (status === 'overdue') {
          installWhere += ` AND ei.status = 'pending' AND ei.due_date < CURRENT_DATE`;
        } else {
          const statusIndex = queryParams.indexOf(status);
          if (statusIndex !== -1) {
            installWhere += ` AND ei.status = $${statusIndex + 1}`;
          }
        }
      }

      const detailQuery = `
         UNION ALL
         SELECT
           (e.id::text || '_inst_' || ei.installment_number) AS id,
           (e.concept || ' (Cuota ' || ei.installment_number || '/' || ei.total_installments || ')') AS concept,
           CAST(ei.amount AS INTEGER) AS amount,
           e.currency::text AS currency,
           CASE 
             WHEN ei.status = 'pending' AND ei.due_date < CURRENT_DATE THEN 'overdue'
             ELSE ei.status::text 
           END AS status,
           ei.due_date::timestamp AS date,
           'credit_card'::text AS payment_method,
           e.category_id AS category_id,
           e.vendor_id AS vendor_id,
           e.template_id AS template_id,
           'Cuota de tarjeta' AS description,
           COALESCE(e.entity_type, 'personal')::text AS entity_type,
           COALESCE(e.period, '')::text AS period,
           v.name AS vendor_name,
           ec.name AS category_name,
           ei.total_installments
         FROM expense_installments ei
         JOIN expenses e ON ei.expense_id = e.id
         LEFT JOIN vendors v ON e.vendor_id = v.id 
         LEFT JOIN expense_categories ec ON e.category_id = ec.id
         ${installWhere}
       `;

      queryStr += detailQuery;

    } else {
      // CASE B: GENERAL VIEW (Summaries) - One row per Card
      const summaryQuery = `
         UNION ALL
         SELECT
           ('card_summary_' || c.id) AS id,
           ('Resumen ' || c.name) AS concept,
           CAST(SUM(ei.amount) AS INTEGER) AS amount,
           'ARS'::text AS currency,
           'pending'::text AS status,
           MAKE_DATE($1::int, $2::int, c.due_day)::timestamp AS date,
           'credit_card'::text AS payment_method,
           '00000000-0000-0000-0000-000000000000'::uuid AS category_id,
           NULL::uuid AS vendor_id,
           NULL::uuid AS template_id,
           'Resumen mensual de tarjeta' AS description,
           'personal'::text AS entity_type,
           ''::text AS period,
           c.name AS vendor_name,
           'Tarjetas' AS category_name,
           COUNT(*) AS total_installments
         FROM expense_installments ei
         JOIN expenses e ON ei.expense_id = e.id
         JOIN cards c ON e.card_id = c.id
         WHERE EXTRACT(YEAR FROM ei.due_date) = $1
           AND EXTRACT(MONTH FROM ei.due_date) = $2
           AND ei.status = 'pending'
           AND (c.name ILIKE $3 OR 'Resumen' ILIKE $3)
           AND e.user_id = $4
         GROUP BY c.id, c.name, c.due_day
       `;

      queryStr += summaryQuery;
    }

    queryStr += ` ORDER BY date DESC LIMIT ${ITEMS_PER_PAGE_EXPENSES} OFFSET ${offset}`;

    // Note: Parameter index management for limit/offset in dynamic query with union is tricky.
    // However, since we embed limit/offset directly in string above, we don't push them to params.
    // But wait, the original code pushed them.
    // "LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}"
    // I replaced it with template literal values for simplicity in this complex update, 
    // assuming ITEMS_PER_PAGE is constant and offset is safe number.
    // Ideally use params but let's stick to safe injection for integers.

    const data = await sql.query(queryStr, queryParams);

    return data.rows.map(expense => ({
      ...expense,
      amount: expense.amount / 100,
      date: new Date(expense.date),
      total_installments: Number(expense.total_installments),
    })) as ExpenseWithVendor[];

  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch expenses.');
  }
}

export async function fetchCardPaymentsDueForMonth(year: number, month: number, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT
        COUNT(*) as total_count,
        COALESCE(SUM(ei.amount), 0) as total_amount
      FROM expense_installments ei
      JOIN expenses e ON ei.expense_id = e.id
      WHERE e.user_id = ${uid}
        AND EXTRACT(YEAR FROM ei.due_date) = ${year}
        AND EXTRACT(MONTH FROM ei.due_date) = ${month}
        AND ei.status = 'pending'
    `;

    const stats = data.rows[0];
    return {
      count: Number(stats.total_count),
      amount: Number(stats.total_amount) / 100,
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch card payments due for month.');
  }
}

export async function fetchPendingRecurringExpensesCount(userId?: string): Promise<number> {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT COUNT(*) as count 
      FROM expense_templates 
      WHERE user_id = ${uid} AND next_due_date <= NOW() AND active = TRUE
  `;
    return Number(data.rows[0].count);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch pending recurring expenses count.');
  }
}

async function getCachedDashboardData(uid: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag(
    CACHE_TAGS.user(uid),
    CACHE_TAGS.dashboard(uid),
    CACHE_TAGS.banks(uid),
    CACHE_TAGS.invoices(uid),
    CACHE_TAGS.expenses(uid),
    CACHE_TAGS.cards(uid),
    CACHE_TAGS.agenda(uid),
  );

  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentYear = today.getFullYear();

  const [
    bankLiquidityResult,
    pendingStatementsResult,
    incomeResult,
    paidExpensesResult,
    burnRateResult,
    nextCardPayment,
    nextRecurring,
    nextInvoiceDue,
    agendaEvents,
    chartDataResult,
    recentActivityResult,
  ] = await Promise.all([
    sql`
      SELECT 
        COALESCE(SUM(balance) FILTER (WHERE currency = 'ARS'), 0) as total_ars,
        COALESCE(SUM(balance) FILTER (WHERE currency = 'USD'), 0) as total_usd
      FROM bank_accounts
      WHERE is_active = TRUE AND user_id = ${uid}
    `,
    sql`
      SELECT COALESCE(SUM(cs.total_amount - COALESCE(cs.paid_amount, 0)), 0) as total 
      FROM card_statements cs
      JOIN cards c ON cs.card_id = c.id
      WHERE cs.status IN ('pending', 'partially_paid') AND c.user_id = ${uid}
    `,
    sql`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM invoices 
      WHERE status IN ('paid', 'pagado', 'cobrado', 'facturado') 
        AND user_id = ${uid}
        AND EXTRACT(MONTH FROM issue_date) = ${currentMonth} 
        AND EXTRACT(YEAR FROM issue_date) = ${currentYear}
    `,
    sql`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE payment_method != 'credit_card'
        AND status = 'paid'
        AND user_id = ${uid}
        AND EXTRACT(MONTH FROM date) = ${currentMonth} 
        AND EXTRACT(YEAR FROM date) = ${currentYear}
    `,
    sql`
      WITH monthly_stats AS (
        SELECT 
          date_trunc('month', date) as m, 
          SUM(amount) as total
        FROM expenses
        WHERE status = 'paid'
          AND payment_method != 'credit_card'
          AND user_id = ${uid}
          AND date >= date_trunc('month', CURRENT_DATE) - INTERVAL '6 months'
        GROUP BY 1
      )
      SELECT COALESCE(AVG(total), 0) as avg_expense FROM monthly_stats
    `,
    sql`
      SELECT cs.id as statement_id, cs.due_date, (cs.total_amount - COALESCE(cs.paid_amount, 0)) as remaining_amount, cs.card_id, c.name as card_name
      FROM card_statements cs
      JOIN cards c ON cs.card_id = c.id
      WHERE cs.status IN ('pending', 'partially_paid') 
        AND cs.due_date >= CURRENT_DATE 
        AND c.user_id = ${uid}
      ORDER BY cs.due_date ASC
      LIMIT 1
    `,
    sql`
      SELECT next_due_date, amount, concept
      FROM expense_templates
      WHERE next_due_date >= CURRENT_DATE 
        AND active = TRUE 
        AND user_id = ${uid}
      ORDER BY next_due_date ASC
      LIMIT 1
    `,
    sql`
      SELECT invoices.id, invoices.due_date, invoices.amount, invoices.currency, clients.name
      FROM invoices
      JOIN clients ON invoices.client_id = clients.id
      WHERE invoices.status IN ('pendiente', 'pending')
        AND invoices.user_id = ${uid}
      ORDER BY invoices.due_date ASC
      LIMIT 1
    `,
    sql`
      SELECT COUNT(*) as count, MIN(start_time) as next_event_time, MIN(title) as next_event_title
      FROM calendar_events 
      WHERE user_id = ${uid} 
        AND start_time BETWEEN NOW() AND NOW() + INTERVAL '7 days'
    `,
    sql`
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', CURRENT_DATE) - INTERVAL '11 months',
          date_trunc('month', CURRENT_DATE),
          '1 month'::interval
        ) AS m_date
      ),
      monthly_incomes AS (
        SELECT 
          date_trunc('month', issue_date) AS m_date,
          SUM(amount) AS total
        FROM invoices
        WHERE status IN ('paid', 'pagado', 'cobrado', 'facturado')
          AND user_id = ${uid}
          AND issue_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '11 months'
        GROUP BY 1
      ),
      monthly_expenses AS (
        SELECT 
          date_trunc('month', date) AS m_date,
          SUM(amount) AS total
        FROM expenses
        WHERE status = 'paid'
          AND payment_method != 'credit_card'
          AND user_id = ${uid}
          AND date >= date_trunc('month', CURRENT_DATE) - INTERVAL '11 months'
        GROUP BY 1
      )
      SELECT 
        to_char(m.m_date, 'Mon') AS month_label,
        COALESCE(inc.total, 0) / 100.0 AS income,
        COALESCE(exp.total, 0) / 100.0 AS expense
      FROM months m
      LEFT JOIN monthly_incomes inc ON m.m_date = inc.m_date
      LEFT JOIN monthly_expenses exp ON m.m_date = exp.m_date
      ORDER BY m.m_date ASC
    `,
    sql`
      (SELECT 'invoice' as type, id::text, amount, status, issue_date as date, 
        (SELECT name FROM clients WHERE id = invoices.client_id) as description, 
        'Ingreso' as category
       FROM invoices 
       WHERE user_id = ${uid} 
       ORDER BY issue_date DESC LIMIT 5)
      UNION ALL
      (SELECT 'expense' as type, id::text, amount, status, date, concept as description,
        (SELECT name FROM expense_categories WHERE id = expenses.category_id) as category
       FROM expenses 
       WHERE user_id = ${uid} 
       ORDER BY date DESC LIMIT 5)
      ORDER BY date DESC LIMIT 5
    `,
  ]);

  const totalBankARS = Number(bankLiquidityResult.rows[0].total_ars || 0) / 100;
  const totalBankUSD = Number(bankLiquidityResult.rows[0].total_usd || 0) / 100;
  const pendingCardDebt = Number(pendingStatementsResult.rows[0].total || 0);
  const income = Number(incomeResult.rows[0].total || 0) / 100;
  const paidExpenses = Number(paidExpensesResult.rows[0].total || 0) / 100;
  const expensesTotal = paidExpenses + pendingCardDebt;
  const burnRate = Number(burnRateResult.rows[0].avg_expense || 0) / 100;
  const safeToSpend = totalBankARS - pendingCardDebt;
  const runwayMonths = burnRate > 0 && safeToSpend > 0 ? safeToSpend / burnRate : 0;

  let expenseStatus = null;
  if (nextCardPayment.rows.length > 0) {
    const row = nextCardPayment.rows[0];
    expenseStatus = {
      type: 'card' as const,
      statementId: row.statement_id,
      cardName: row.card_name,
      cardId: row.card_id,
      date: new Date(row.due_date),
      amount: Number(row.remaining_amount),
      label: `Resumen Tarjeta ${row.card_name}`,
    };
  } else if (nextRecurring.rows.length > 0) {
    expenseStatus = {
      type: 'recurring' as const,
      date: new Date(nextRecurring.rows[0].next_due_date),
      amount: Number(nextRecurring.rows[0].amount) / 100,
      label: nextRecurring.rows[0].concept,
    };
  }

  let invoiceStatus = null;
  if (nextInvoiceDue.rows.length > 0) {
    const row = nextInvoiceDue.rows[0];
    invoiceStatus = {
      id: row.id,
      client: row.name,
      currency: ((row.currency || 'ARS').toUpperCase() === 'USD' ? 'USD' : 'ARS') as 'ARS' | 'USD',
      date: new Date(row.due_date),
      amount: Number(row.amount) / 100,
      isOverdue: new Date(row.due_date) < today,
    };
  }

  const agendaStatus = {
    count: Number(agendaEvents.rows[0].count),
    nextEvent: agendaEvents.rows[0].next_event_title
      ? {
        title: agendaEvents.rows[0].next_event_title,
        date: new Date(agendaEvents.rows[0].next_event_time),
      }
      : null,
  };

  const chartData = chartDataResult.rows.map((r) => ({
    name: r.month_label.toUpperCase(),
    income: Number(r.income),
    expense: Number(r.expense),
    baseline: burnRate,
  }));

  const recentActivity = recentActivityResult.rows.map((row) => ({
    id: String(row.id),
    type: String(row.type) as 'invoice' | 'expense',
    description: row.description ? String(row.description) : null,
    category: row.category ? String(row.category) : null,
    status: row.status ? String(row.status) : undefined,
    amount: Number(row.amount) / 100,
    date: new Date(row.date),
  }));

  return {
    metrics: {
      runway: runwayMonths,
      safeToSpend,
      totalBankARS,
      totalBankUSD,
      burnRate,
      income,
      expenses: expensesTotal,
    },
    predictiveStatus: {
      expenses: expenseStatus,
      invoices: invoiceStatus,
      agenda: agendaStatus,
    } as DashboardPredictiveStatus,
    recentActivity,
    chartData,
  };
}

export async function fetchDashboardData(userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedDashboardData(uid);
  } catch (error) {
    console.error('Overview Data Error:', error);
    throw new Error('Failed to fetch dashboard overview.');
  }
}

export async function fetchUpcomingRecurringExpenses(limit: number = 5, userId?: string): Promise<ExpenseTemplateWithDetails[]> {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT 
        et.id, et.concept, et.amount, et.currency, et.category_id, et.vendor_id, 
        et.frequency, et.start_date, et.end_date, et.next_due_date, 
        et.payment_method, et.card_id, et.active,
        v.name as vendor_name,
        ec.name as category_name
      FROM expense_templates et
      LEFT JOIN vendors v ON et.vendor_id = v.id
      LEFT JOIN expense_categories ec ON et.category_id = ec.id
      WHERE et.user_id = ${uid} AND et.next_due_date > NOW() AND et.active = TRUE
      ORDER BY et.next_due_date ASC
      LIMIT ${limit}
    `;

    return data.rows.map(row => ({
      ...row,
      amount: Number(row.amount) / 100,
      start_date: new Date(row.start_date),
      next_due_date: new Date(row.next_due_date),
      end_date: row.end_date ? new Date(row.end_date) : null,
    })) as ExpenseTemplateWithDetails[];
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch upcoming recurring expenses.');
  }
}

// --- CARDS DASHBOARD ANALYTICS ---

export interface CardActivityItem {
  concept: string;
  amount: number;
  date: Date;
  card_name: string;
  card_color: string;
  category_name?: string | null;
}

export async function fetchGlobalCardActivity(limit: number = 6, userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const data = await sql`
      SELECT * FROM (
        SELECT 
          e.id::text AS id,
          e.concept,
          e.amount,
          e.date,
          e.status::text AS status,
          c.name AS card_name,
          c.color AS card_color
        FROM expenses e
        JOIN cards c ON e.card_id = c.id
        WHERE e.user_id = ${uid}

        UNION ALL

        SELECT
          'stmt-' || cs.id::text AS id,
          ('Pago resumen ' || c.name) AS concept,
          ROUND(cs.total_amount * 100) AS amount,
          COALESCE(cs.due_date, cs.closing_date, cs.statement_month) AS date,
          'paid' AS status,
          c.name AS card_name,
          c.color AS card_color
        FROM card_statements cs
        JOIN cards c ON cs.card_id = c.id
        WHERE c.user_id = ${uid} AND cs.status = 'paid'
      ) combined
      ORDER BY date DESC, id DESC
      LIMIT ${limit}
    `;

    return data.rows.map(row => ({
      id: String(row.id),
      concept: row.concept,
      amount: Number(row.amount) / 100,
      date: new Date(row.date),
      status: row.status,
      card_name: row.card_name,
      card_color: row.card_color || '#64748b',
      cardName: row.card_name,
      cardColor: row.card_color || '#64748b',
    }));
  } catch (error) {
    console.error('Database Error in fetchGlobalCardActivity:', error);
    return [];
  }
}

export async function fetchCardSpendingDistribution(year: number, month: number, userId?: string) {
  const uid = await resolveUserId(userId);
  const periodDate = `${year}-${String(month).padStart(2, '0')}-01`;

  try {
    const data = await sql`
      SELECT 
        c.name,
        COALESCE(cs.total_amount, 0) AS value,
        c.color
      FROM cards c
      JOIN card_statements cs 
        ON c.id = cs.card_id 
       AND cs.statement_month = ${periodDate}::date
      WHERE c.user_id = ${uid} AND cs.total_amount > 0
      ORDER BY value DESC
    `;

    return data.rows.map(row => ({
      name: row.name,
      value: Number(row.value),
      color: row.color || '#3b82f6',
    }));
  } catch (error) {
    console.error('Database Error in fetchCardSpendingDistribution:', error);
    return [];
  }
}


async function getCachedCardsWithMonthlyStatement(uid: string, year: number, month: number): Promise<CardWithStatement[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.cards(uid));
  const periodDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const data = await sql`
    SELECT 
      c.id,
      c.name,
      c.last_four_digits,
      c.closing_day,
      c.due_day,
      c.color,
      cs.id AS statement_id,
      cs.total_amount,
      COALESCE(cs.paid_amount, 0) AS paid_amount,
      cs.due_date,
      cs.status AS statement_status
    FROM cards c
    LEFT JOIN card_statements cs 
      ON c.id = cs.card_id 
     AND cs.statement_month = ${periodDate}::date
    WHERE c.user_id = ${uid}
    ORDER BY c.name ASC
  `;

  return data.rows.map(row => ({
    id: row.id,
    name: row.name,
    last_four_digits: row.last_four_digits,
    closing_day: row.closing_day,
    due_day: row.due_day,
    color: row.color,
    statement: row.statement_id ? {
      id: row.statement_id,
      totalAmount: Number(row.total_amount),
      paidAmount: Number(row.paid_amount || 0),
      dueDate: new Date(row.due_date),
      status: row.statement_status as 'pending' | 'partially_paid' | 'paid',
    } : null,
  }));
}

export async function fetchCardsWithMonthlyStatement(year: number, month: number, userId?: string): Promise<CardWithStatement[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedCardsWithMonthlyStatement(uid, year, month);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch cards with monthly statement.');
  }
}

export async function fetchCardDetail(cardId: string, year: number, month: number, userId?: string) {
  const uid = await resolveUserId(userId);
  const periodDate = `${year}-${String(month).padStart(2, '0')}-01`;

  try {
    const [cardRes, currentStatementRes, historyRes] = await Promise.all([
      sql`SELECT * FROM cards WHERE id = ${cardId} AND user_id = ${uid}`,
      sql`SELECT cs.* FROM card_statements cs JOIN cards c ON cs.card_id = c.id WHERE cs.card_id = ${cardId} AND c.user_id = ${uid} AND cs.statement_month = ${periodDate}::date`,
      sql`
        SELECT cs.* FROM card_statements cs
        JOIN cards c ON cs.card_id = c.id
        WHERE cs.card_id = ${cardId} AND c.user_id = ${uid}
        ORDER BY cs.statement_month DESC 
        LIMIT 12
      `
    ]);

    if (cardRes.rows.length === 0) return null;

    const card = cardRes.rows[0];
    const currentStatement = currentStatementRes.rows[0] ? {
      id: Number(currentStatementRes.rows[0].id),
      totalAmount: Number(currentStatementRes.rows[0].total_amount),
      paidAmount: Number(currentStatementRes.rows[0].paid_amount || 0),
      dueDate: new Date(currentStatementRes.rows[0].due_date),
      status: currentStatementRes.rows[0].status as 'pending' | 'partially_paid' | 'paid',
    } : null;

    const history = historyRes.rows.map(row => ({
      id: Number(row.id),
      statementMonth: new Date(row.statement_month),
      totalAmount: Number(row.total_amount),
      paidAmount: Number(row.paid_amount || 0),
      dueDate: new Date(row.due_date),
      status: row.status as 'pending' | 'partially_paid' | 'paid',
    }));

    return {
      card: {
        id: card.id,
        name: card.name,
        lastFourDigits: card.last_four_digits,
        closingDay: card.closing_day,
        dueDay: card.due_day,
        color: card.color,
      },
      currentStatement,
      history,
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch card detail.');
  }
}

async function getCachedBankAccounts(uid: string): Promise<BankAccount[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.banks(uid));
  const data = await sql`
    SELECT 
      id, 
      name, 
      account_type, 
      currency, 
      balance, 
      color, 
      is_active, 
      created_at, 
      updated_at
    FROM bank_accounts
    WHERE is_active = TRUE AND user_id = ${uid}
    ORDER BY currency ASC, balance DESC
  `;

  return data.rows.map((row) => ({
    id: row.id,
    name: row.name,
    account_type: row.account_type,
    currency: row.currency,
    balance: Number(row.balance) / 100,
    color: row.color || '#10b981',
    is_active: row.is_active,
    created_at: new Date(row.created_at),
    updated_at: new Date(row.updated_at),
  })) as BankAccount[];
}

export async function fetchBankAccounts(userId?: string): Promise<BankAccount[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedBankAccounts(uid);
  } catch (error) {
    console.error('Database Error in fetchBankAccounts:', error);
    throw new Error('No se pudieron obtener las cuentas bancarias.');
  }
}

export async function fetchBankLiquiditySummary(userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    const accounts = await getCachedBankAccounts(uid);
    let totalARS = 0;
    let totalUSD = 0;
    for (const acc of accounts) {
      if (acc.currency === 'ARS') totalARS += acc.balance;
      if (acc.currency === 'USD') totalUSD += acc.balance;
    }
    return { totalARS, totalUSD };
  } catch (error) {
    console.error('Database Error in fetchBankLiquiditySummary:', error);
    return { totalARS: 0, totalUSD: 0 };
  }
}

async function getCachedBankTransfers(uid: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.banks(uid));
  const result = await sql`
    SELECT 
      bt.id,
      bt.amount,
      bt.notes,
      bt.created_at,
      fa.name AS from_account_name,
      fa.currency AS from_account_currency,
      fa.color AS from_account_color,
      ta.name AS to_account_name,
      ta.currency AS to_account_currency,
      ta.color AS to_account_color
    FROM bank_transfers bt
    JOIN bank_accounts fa ON bt.from_account_id = fa.id
    JOIN bank_accounts ta ON bt.to_account_id = ta.id
    WHERE fa.user_id = ${uid}
    ORDER BY bt.created_at DESC
    LIMIT 25
  `;

  return result.rows.map((row) => ({
    id: row.id,
    amount: Number(row.amount) / 100,
    notes: row.notes,
    createdAt: new Date(row.created_at),
    fromAccount: {
      name: row.from_account_name,
      currency: row.from_account_currency,
      color: row.from_account_color,
    },
    toAccount: {
      name: row.to_account_name,
      currency: row.to_account_currency,
      color: row.to_account_color,
    },
  }));
}

export async function fetchBankTransfers(userId?: string) {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedBankTransfers(uid);
  } catch (error) {
    console.error('Error al obtener transferencias bancarias:', error);
    return [];
  }
}

// --- DASHBOARD HOMEPAGE FOCUS & DUES ---

async function getCachedTodayPendingEvents(uid: string): Promise<CalendarEvent[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.agenda(uid));
  const data = await sql<CalendarEvent>`
    SELECT 
      e.*,
      c.name as client_name,
      c.image_url as client_image_url
    FROM calendar_events e
    LEFT JOIN clients c ON e.related_client_id = c.id
    WHERE 
      e.user_id = ${uid}
      AND DATE(e.start_time) = CURRENT_DATE
      AND e.status = 'pending'
    ORDER BY e.start_time ASC
  `;
  return data.rows.map(row => ({
    ...row,
    start_time: new Date(row.start_time),
    end_time: new Date(row.end_time || row.start_time),
    created_at: new Date(row.created_at),
  }));
}

export async function fetchTodayPendingEvents(userId?: string): Promise<CalendarEvent[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedTodayPendingEvents(uid);
  } catch (error) {
    console.error('Database Error in fetchTodayPendingEvents:', error);
    return [];
  }
}

async function getCachedAgendaNotes(uid: string): Promise<CalendarEvent[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.agenda(uid));
  const data = await sql<CalendarEvent>`
    SELECT 
      e.*,
      c.name as client_name,
      c.image_url as client_image_url
    FROM calendar_events e
    LEFT JOIN clients c ON e.related_client_id = c.id
    WHERE 
      e.user_id = ${uid}
      AND e.status = 'pending'
      AND e.type = 'reminder'
    ORDER BY
      CASE e.priority
        WHEN 'urgent' THEN 0
        WHEN 'high' THEN 1
        WHEN 'medium' THEN 2
        ELSE 3
      END ASC,
      e.created_at DESC
    LIMIT 5
  `;
  return data.rows.map(row => ({
    ...row,
    start_time: new Date(row.start_time),
    end_time: new Date(row.end_time || row.start_time),
    created_at: new Date(row.created_at),
  }));
}

export async function fetchAgendaNotes(userId?: string): Promise<CalendarEvent[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedAgendaNotes(uid);
  } catch (error) {
    console.error('Database Error in fetchAgendaNotes:', error);
    return [];
  }
}

export interface UpcomingDueItem {
  id: string;
  type: 'invoice' | 'card' | 'card_closing' | 'commitment';
  title: string;
  subtitle?: string;
  description?: string | null;
  amount?: number | null;
  currency?: string;
  dueDate: Date;
  isOverdue: boolean;
  targetUrl: string;
  detailUrl?: string;
  avatarUrl?: string | null;
  clientEmail?: string | null;
  clientBrand?: string | null;
  invoiceNumber?: number | null;
  issueDate?: Date | null;
  cardLastFour?: string | null;
  totalAmount?: number | null;
  paidAmount?: number | null;
}

function getNextOccurrenceOfDay(dayOfMonth: number): Date {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysInCurrentMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const clampedCurrent = Math.min(dayOfMonth, daysInCurrentMonth);
  const candidate = new Date(today.getFullYear(), today.getMonth(), clampedCurrent);
  if (candidate >= today) return candidate;
  const nextMonth = today.getMonth() + 1;
  const daysInNextMonth = new Date(today.getFullYear(), nextMonth + 1, 0).getDate();
  return new Date(today.getFullYear(), nextMonth, Math.min(dayOfMonth, daysInNextMonth));
}

async function getCachedUpcomingDues(uid: string): Promise<UpcomingDueItem[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.user(uid), CACHE_TAGS.invoices(uid), CACHE_TAGS.cards(uid), CACHE_TAGS.agenda(uid));

  const [invoicesResult, statementsResult, cardsResult, commitmentsResult] = await Promise.all([
    sql`
      SELECT 
        i.id,
        i.invoice_number,
        i.amount,
        i.currency,
        i.issue_date,
        i.due_date,
        c.name as client_name,
        c.brand as client_brand,
        c.email as client_email,
        c.image_url as client_image_url,
        CASE
          WHEN i.status = 'vencido' OR (i.status = 'pendiente' AND i.due_date < CURRENT_DATE) THEN TRUE
          ELSE FALSE
        END as is_overdue
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      WHERE i.user_id = ${uid} AND i.status IN ('pendiente', 'vencido')
      ORDER BY i.due_date ASC
      LIMIT 4
    `,
    sql`
      SELECT 
        cs.id,
        cs.total_amount,
        COALESCE(cs.paid_amount, 0) as paid_amount,
        (cs.total_amount - COALESCE(cs.paid_amount, 0)) as remaining_amount,
        cs.due_date,
        cs.card_id,
        c.name as card_name,
        c.last_four_digits as card_last_four,
        CASE
          WHEN cs.due_date < CURRENT_DATE THEN TRUE
          ELSE FALSE
        END as is_overdue
      FROM card_statements cs
      JOIN cards c ON cs.card_id = c.id
      WHERE c.user_id = ${uid} AND cs.status IN ('pending', 'partially_paid')
      ORDER BY cs.due_date ASC
      LIMIT 3
    `,
    sql`
      SELECT id, name, last_four_digits, closing_day, due_day
      FROM cards
      WHERE user_id = ${uid}
      ORDER BY name ASC
    `,
    sql`
      SELECT
        e.id,
        e.title,
        e.description,
        e.start_time,
        c.name as client_name,
        c.image_url as client_image_url
      FROM calendar_events e
      LEFT JOIN clients c ON e.related_client_id = c.id
      WHERE e.user_id = ${uid}
        AND e.status = 'pending'
        AND e.type = 'meeting'
        AND e.start_time >= CURRENT_DATE
      ORDER BY e.start_time ASC
      LIMIT 4
    `,
  ]);

  const items: UpcomingDueItem[] = [];

  invoicesResult.rows.forEach(row => {
    items.push({
      id: `inv-${row.id}`,
      type: 'invoice',
      title: row.client_name,
      subtitle: row.invoice_number ? `Factura #${row.invoice_number}` : 'Vencimiento de factura',
      amount: Number(row.amount) / 100,
      currency: row.currency || 'ARS',
      dueDate: new Date(row.due_date),
      isOverdue: Boolean(row.is_overdue),
      targetUrl: `/dashboard/finances/invoices?query=${encodeURIComponent(row.client_name)}`,
      detailUrl: `/dashboard/finances/invoices/${row.id}/details`,
      avatarUrl: row.client_image_url || null,
      clientEmail: row.client_email || null,
      clientBrand: row.client_brand || null,
      invoiceNumber: row.invoice_number ? Number(row.invoice_number) : null,
      issueDate: row.issue_date ? new Date(row.issue_date) : null,
    });
  });

  statementsResult.rows.forEach(row => {
    items.push({
      id: `card-${row.id}`,
      type: 'card',
      title: `Vencimiento ${row.card_name}`,
      subtitle: row.card_last_four ? `Tarjeta •••• ${row.card_last_four}` : 'Vencimiento de tarjeta',
      amount: Number(row.remaining_amount),
      currency: 'ARS',
      dueDate: new Date(row.due_date),
      isOverdue: Boolean(row.is_overdue),
      targetUrl: `/dashboard/finances/cards/${row.card_id}`,
      detailUrl: `/dashboard/finances/cards/${row.card_id}`,
      cardLastFour: row.card_last_four || null,
      totalAmount: Number(row.total_amount),
      paidAmount: Number(row.paid_amount),
    });
  });

  cardsResult.rows.forEach(row => {
    const closingDay = Number(row.closing_day);
    if (!Number.isFinite(closingDay) || closingDay < 1) return;
    const nextClosing = getNextOccurrenceOfDay(closingDay);
    items.push({
      id: `closing-${row.id}`,
      type: 'card_closing',
      title: `Cierre ${row.name}`,
      subtitle: row.last_four_digits ? `Tarjeta •••• ${row.last_four_digits}` : 'Cierre de tarjeta',
      description: row.due_day ? `Vencimiento estimado día ${row.due_day}` : null,
      amount: null,
      dueDate: nextClosing,
      isOverdue: false,
      targetUrl: `/dashboard/finances/cards/${row.id}`,
      detailUrl: `/dashboard/finances/cards/${row.id}`,
      cardLastFour: row.last_four_digits || null,
    });
  });

  commitmentsResult.rows.forEach(row => {
    items.push({
      id: `meet-${row.id}`,
      type: 'commitment',
      title: row.title,
      subtitle: row.client_name ? `Compromiso · ${row.client_name}` : 'Compromiso de agenda',
      description: row.description || null,
      amount: null,
      dueDate: new Date(row.start_time),
      isOverdue: false,
      targetUrl: '/dashboard/agenda',
      detailUrl: '/dashboard/agenda',
      avatarUrl: row.client_image_url || null,
    });
  });

  items.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  return items.slice(0, 6);
}

export async function fetchUpcomingDues(userId?: string): Promise<UpcomingDueItem[]> {
  const uid = await resolveUserId(userId);
  try {
    return await getCachedUpcomingDues(uid);
  } catch (error) {
    console.error('Database Error in fetchUpcomingDues:', error);
    return [];
  }
}

export async function fetchPublicInvoiceById(id: string) {
  try {
    const invoiceRes = await sql`
      SELECT
        i.id,
        i.invoice_number,
        i.amount,
        i.currency,
        i.issue_date,
        i.due_date,
        i.status,
        i.discount,
        i.notes,
        c.name AS client_name,
        c.email AS client_email,
        c.brand AS client_brand,
        comp.name AS company_name,
        comp.address AS company_address,
        comp.email AS company_email,
        comp.tax_id AS company_tax_id
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      LEFT JOIN companies comp ON i.company_id = comp.id
      WHERE i.id = ${id}
      LIMIT 1
    `;

    if (invoiceRes.rows.length === 0) return null;
    const inv = invoiceRes.rows[0];

    const itemsRes = await sql`
      SELECT description, quantity, unit_price, total_price
      FROM invoice_items
      WHERE invoice_id = ${id}
      ORDER BY id ASC
    `;

    return {
      id: String(inv.id),
      invoiceNumber: inv.invoice_number,
      amount: Number(inv.amount) / 100,
      currency: inv.currency || 'ARS',
      issueDate: new Date(inv.issue_date),
      dueDate: new Date(inv.due_date),
      status: String(inv.status || 'pendiente'),
      discount: Number(inv.discount || 0),
      notes: inv.notes || '',
      client: {
        name: inv.client_name,
        email: inv.client_email,
        brand: inv.client_brand,
      },
      company: inv.company_name
        ? {
            name: inv.company_name,
            address: inv.company_address,
            email: inv.company_email,
            taxId: inv.company_tax_id,
          }
        : null,
      items: itemsRes.rows.map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unit_price) / 100,
        totalPrice: Number(item.total_price) / 100,
      })),
    };
  } catch (error) {
    console.error('Database Error in fetchPublicInvoiceById:', error);
    return null;
  }
}