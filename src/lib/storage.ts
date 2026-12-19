// 禁用网站存储时，收藏与备注仍可在本次浏览中使用。
const memory = new Map<string, string>();
export const storage = {
  getItem(key: string) {
    if (memory.has(key)) return memory.get(key)!;
    try { return localStorage.getItem(key); } catch { return null; }
  },
  setItem(key: string, value: string) {
    try { localStorage.setItem(key, value); memory.delete(key); }
    catch { memory.set(key, value); }
  },
};
