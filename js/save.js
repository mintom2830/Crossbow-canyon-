// Small keepsakes between visits: choices, best scores, coins. Quietly does nothing where storage is blocked.
export const keep = {
  get(k, d = null) { try { return localStorage.getItem('acqua-alta-' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('acqua-alta-' + k, v); } catch { } },
  num(k, d = 0) { const n = +this.get(k, d); return Number.isFinite(n) ? n : d; },
};
