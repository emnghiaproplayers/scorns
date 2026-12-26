/** Why an account change is refused; null when it is fine. */
export type StaffChangeProblem = 'SELF_CHANGE' | 'LAST_ADMIN';

export function staffChangeProblem(input: {
  actorId: string;
  target: { id: string; role: string; locked: boolean };
  change: { role?: string; locked?: boolean };
  /** Admins who can sign in now, the target included when they are one. */
  activeAdmins: number;
}): StaffChangeProblem | null {
  const { actorId, target, change, activeAdmins } = input;
  const role = change.role ?? target.role;
  const locked = change.locked ?? target.locked;
  if (role === target.role && locked === target.locked) return null;
  if (actorId === target.id) return 'SELF_CHANGE';
  const wasAdmin = target.role === 'ADMIN' && !target.locked;
  const staysAdmin = role === 'ADMIN' && !locked;
  return wasAdmin && !staysAdmin && activeAdmins <= 1 ? 'LAST_ADMIN' : null;
}
