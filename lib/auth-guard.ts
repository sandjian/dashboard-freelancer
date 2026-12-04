import { cache } from 'react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export interface AuthenticatedUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  onboardingCompleted?: boolean;
}

/**
 * Deduplica la resolución de sesión dentro de un mismo render RSC usando React.cache().
 */
const getCachedSessionUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  return session.user as AuthenticatedUser;
});

/**
 * Obtiene el usuario autenticado actual en Server Components o Server Actions.
 * Si no está autenticado o carece de ID, redirige automáticamente a /login.
 */
export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCachedSessionUser();

  if (!user) {
    redirect('/login');
  }

  return user;
}

/**
 * Obtiene el ID del usuario opcionalmente provisto como argumento,
 * o lo resuelve de la sesión activa si no se proporcionó.
 */
export async function resolveUserId(providedUserId?: string): Promise<string> {
  if (providedUserId) return providedUserId;
  const user = await requireUser();
  return user.id;
}
