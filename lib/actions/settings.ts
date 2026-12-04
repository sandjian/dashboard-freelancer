'use server';

import { sql } from '@vercel/postgres';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/lib/auth-guard';
import { invalidateUserCache, CACHE_TAGS } from '@/lib/cache-tags';

const ProfileSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.'),
  image_url: z.string().optional().nullable(),
});

const PreferencesSchema = z.object({
  default_currency: z.enum(['ARS', 'USD']).default('ARS'),
  monthly_income_goal: z.coerce.number().min(0).default(0),
  monthly_spending_limit: z.coerce.number().min(0).default(0),
});

export async function updateProfileSettings(formData: FormData) {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse({
    name: formData.get('name')?.toString() ?? '',
    image_url: formData.get('image_url')?.toString() || null,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || 'Datos inválidos.',
    };
  }

  const { name, image_url } = parsed.data;

  try {
    await sql`
      UPDATE users
      SET name = ${name},
          image_url = COALESCE(${image_url ?? null}, image_url)
      WHERE id = ${user.id}
    `;

    invalidateUserCache(user.id, [CACHE_TAGS.user(user.id)]);
    revalidatePath('/[locale]/dashboard', 'layout');
    revalidatePath('/dashboard/settings');
    revalidatePath('/dashboard');

    return { success: true, message: 'Perfil actualizado correctamente.' };
  } catch (error) {
    console.error('Database Error in updateProfileSettings:', error);
    return { success: false, message: 'No se pudo actualizar el perfil.' };
  }
}

export async function updateFinancialPreferences(formData: FormData) {
  const user = await requireUser();
  const parsed = PreferencesSchema.safeParse({
    default_currency: formData.get('default_currency') || 'ARS',
    monthly_income_goal: formData.get('monthly_income_goal') || 0,
    monthly_spending_limit: formData.get('monthly_spending_limit') || 0,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: 'Revisa los montos ingresados.',
    };
  }

  const { default_currency, monthly_income_goal, monthly_spending_limit } = parsed.data;

  try {
    await sql`
      UPDATE users
      SET default_currency = ${default_currency},
          monthly_income_goal = ${Math.round(monthly_income_goal)},
          monthly_spending_limit = ${monthly_spending_limit}
      WHERE id = ${user.id}
    `;

    invalidateUserCache(user.id, [
      CACHE_TAGS.user(user.id),
      CACHE_TAGS.expenses(user.id),
      CACHE_TAGS.dashboard(user.id),
    ]);
    revalidatePath('/[locale]/dashboard', 'layout');
    revalidatePath('/dashboard/settings');
    revalidatePath('/dashboard/finances/expenses');
    revalidatePath('/dashboard');

    return { success: true, message: 'Preferencias guardadas correctamente.' };
  } catch (error) {
    console.error('Database Error in updateFinancialPreferences:', error);
    return { success: false, message: 'No se pudieron guardar las preferencias.' };
  }
}

export async function setDefaultCompany(companyId: string) {
  const user = await requireUser();
  const db = await sql.connect();
  try {
    await db.query('BEGIN');
    await db.query(`UPDATE companies SET is_default = FALSE WHERE user_id = $1`, [user.id]);
    await db.query(`UPDATE companies SET is_default = TRUE WHERE id = $1 AND user_id = $2`, [
      companyId,
      user.id,
    ]);
    await db.query('COMMIT');

    invalidateUserCache(user.id, [CACHE_TAGS.companies(user.id), CACHE_TAGS.user(user.id)]);
    revalidatePath('/dashboard/settings');
    revalidatePath('/dashboard/finances/invoices/create');
    return { success: true };
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Database Error in setDefaultCompany:', error);
    return { success: false, message: 'No se pudo cambiar la empresa predeterminada.' };
  } finally {
    db.release();
  }
}
