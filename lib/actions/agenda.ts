'use server';

import { sql } from '@vercel/postgres';
import { revalidatePath } from 'next/cache';
import { CalendarEventSchema, CalendarEventFormState } from '@/lib/definitions';
import { requireUser } from '@/lib/auth-guard';
import { invalidateUserCache, CACHE_TAGS } from '@/lib/cache-tags';

const CreateEvent = CalendarEventSchema.omit({ id: true });

export async function createEvent(
  prevState: CalendarEventFormState | null | undefined,
  formData: FormData
) {
  const user = await requireUser();
  const rawId = formData.get('id')?.toString().trim() || undefined;
  const rawClient = formData.get('related_client_id')?.toString().trim();
  const rawInvoice = formData.get('related_invoice_id')?.toString().trim();

  const validatedFields = CreateEvent.safeParse({
    title: formData.get('title'),
    description: formData.get('description') || null,
    start_time: formData.get('start_time') || new Date(),
    end_time: formData.get('end_time') || new Date(),
    type: formData.get('type') || 'meeting',
    priority: formData.get('priority') || 'medium',
    is_all_day: formData.get('is_all_day') === 'on',
    related_client_id: !rawClient || rawClient === 'none' ? null : rawClient,
    related_invoice_id: !rawInvoice || rawInvoice === 'none' ? null : rawInvoice,
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Campos incompletos. No se pudo guardar el registro.',
    };
  }

  const {
    title,
    description,
    start_time,
    end_time,
    type,
    priority,
    is_all_day,
    related_client_id,
    related_invoice_id,
  } = validatedFields.data;

  try {
    if (rawId) {
      await sql`
        UPDATE calendar_events
        SET title = ${title},
            description = ${description ?? null},
            start_time = ${start_time.toISOString()},
            end_time = ${end_time.toISOString()},
            type = ${type},
            priority = ${priority || 'medium'},
            is_all_day = ${is_all_day},
            related_client_id = ${related_client_id ?? null},
            related_invoice_id = ${related_invoice_id ?? null}
        WHERE id = ${rawId} AND user_id = ${user.id}
      `;
    } else {
      await sql`
        INSERT INTO calendar_events (
          user_id, title, description, start_time, end_time, type, priority, is_all_day, status, related_client_id, related_invoice_id
        )
        VALUES (
          ${user.id}, ${title}, ${description ?? null}, ${start_time.toISOString()}, ${end_time.toISOString()}, ${type}, ${priority || 'medium'}, ${is_all_day}, 'pending', ${related_client_id ?? null}, ${related_invoice_id ?? null}
        )
      `;
    }
  } catch (error) {
    console.error('Database Error in createEvent:', error);
    return {
      message: 'Error de base de datos: No se pudo guardar el registro.',
    };
  }

  invalidateUserCache(user.id, [CACHE_TAGS.agenda(user.id)]);
  revalidatePath('/[locale]/dashboard', 'layout');
  revalidatePath('/dashboard/agenda');
  revalidatePath('/dashboard');
  return { message: 'Success' };
}

export async function deleteEvent(id: string) {
  const user = await requireUser();
  try {
    await sql`DELETE FROM calendar_events WHERE id = ${id} AND user_id = ${user.id}`;
    invalidateUserCache(user.id, [CACHE_TAGS.agenda(user.id)]);
    revalidatePath('/[locale]/dashboard', 'layout');
    revalidatePath('/dashboard/agenda');
    revalidatePath('/dashboard');
    return { message: 'Deleted Event.' };
  } catch (error) {
    console.error('Database Error in deleteEvent:', error);
    return { message: 'Database Error: Failed to Delete Event.' };
  }
}

export async function toggleTaskStatus(id: string, status: 'pending' | 'completed') {
  const user = await requireUser();
  try {
    await sql`
      UPDATE calendar_events 
      SET status = ${status}
      WHERE id = ${id} AND user_id = ${user.id}
    `;
    invalidateUserCache(user.id, [CACHE_TAGS.agenda(user.id)]);
    revalidatePath('/[locale]/dashboard', 'layout');
    revalidatePath('/dashboard/agenda');
    revalidatePath('/dashboard');
  } catch (error) {
    console.error('Database Error in toggleTaskStatus:', error);
    throw new Error('Failed to update task status.');
  }
}
