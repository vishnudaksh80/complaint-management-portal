import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export type UserRole = 'customer' | 'staff' | 'admin';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
}

const INITIAL_ADMIN_EMAIL = 'vishnudaksh80@gmail.com';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName: string
): Promise<DbUser> {
  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const safeName = (displayName || '').trim() || normalizedEmail.split('@')[0] || 'User';

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      const nextRole: UserRole =
        normalizedEmail === INITIAL_ADMIN_EMAIL ? 'admin' : (current.role as UserRole);

      const updated = await db
        .update(users)
        .set({
          email: normalizedEmail || current.email,
          displayName: safeName,
          role: nextRole,
        })
        .where(eq(users.uid, uid))
        .returning();

      return {
        id: updated[0].id,
        uid: updated[0].uid,
        email: updated[0].email,
        displayName: updated[0].displayName,
        role: updated[0].role as UserRole,
      };
    }

    const existingAdmin = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);

    const assignedRole: UserRole =
      normalizedEmail === INITIAL_ADMIN_EMAIL || existingAdmin.length === 0
        ? 'admin'
        : 'customer';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail || `${uid}@users.resolvedesk.local`,
        displayName: safeName,
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail || `${uid}@users.resolvedesk.local`,
          displayName: safeName,
        },
      })
      .returning();

    return {
      id: inserted[0].id,
      uid: inserted[0].uid,
      email: inserted[0].email,
      displayName: inserted[0].displayName,
      role: inserted[0].role as UserRole,
    };
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Failed to verify user account.', { cause: error });
  }
}

export async function listUsers(): Promise<DbUser[]> {
  try {
    const rows = await db.select().from(users);
    return rows.map((r) => ({
      id: r.id,
      uid: r.uid,
      email: r.email,
      displayName: r.displayName,
      role: r.role as UserRole,
    }));
  } catch (error) {
    console.error('Database listUsers failed:', error);
    throw new Error('Failed to load users.', { cause: error });
  }
}

export async function updateUserRole(targetUid: string, role: UserRole): Promise<DbUser | null> {
  try {
    const updated = await db
      .update(users)
      .set({ role })
      .where(eq(users.uid, targetUid))
      .returning();

    if (updated.length === 0) return null;
    const row = updated[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      displayName: row.displayName,
      role: row.role as UserRole,
    };
  } catch (error) {
    console.error('Database updateUserRole failed:', error);
    throw new Error('Failed to update user role.', { cause: error });
  }
}
