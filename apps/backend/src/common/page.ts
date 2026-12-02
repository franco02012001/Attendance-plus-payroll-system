export type Page<T> = {
  items: T[];
  nextCursor?: string;
};

export function pageResult<T extends { id: string }>(rows: T[], limit: number): Page<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  if (!hasMore || items.length === 0) return { items };
  return { items, nextCursor: items[items.length - 1].id };
}
