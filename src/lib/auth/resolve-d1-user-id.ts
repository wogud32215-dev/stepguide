/** session.user.id 는 Google `sub` 일 수 있음; D1 `users.id` 와 맞춘다. */
export async function resolveD1UserId(
  db: D1Database,
  sessionUserId: string,
): Promise<string | null> {
  const trimmed = sessionUserId.trim();
  if (!trimmed) return null;

  const direct = await db
    .prepare("SELECT id FROM users WHERE id = ?")
    .bind(trimmed)
    .first<{ id: string }>();
  if (direct?.id) return direct.id;

  const linked = await db
    .prepare(
      "SELECT userId FROM accounts WHERE provider = ? AND providerAccountId = ?",
    )
    .bind("google", trimmed)
    .first<{ userId: string }>();
  return linked?.userId ?? null;
}