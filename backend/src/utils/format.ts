export function formatDoc<T>(obj: T): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(formatDoc);
  if (obj instanceof Date) return obj;
  if (typeof obj === 'object') {
    const formatted: any = {};
    for (const [key, value] of Object.entries(obj)) {
      formatted[key] = formatDoc(value);
    }
    if ('id' in (obj as any) && !('_id' in formatted)) {
      formatted._id = (obj as any).id;
    }
    return formatted;
  }
  return obj;
}
