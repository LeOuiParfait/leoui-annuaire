/** Communes d'un département ou d'une région (API officielle geo.api.gouv.fr). */
export async function resolveAreaCities(type: 'department' | 'region', code: string): Promise<string[]> {
  const base = 'https://geo.api.gouv.fr';
  const names = new Set<string>();
  try {
    if (type === 'department') {
      const res = await fetch(`${base}/departements/${encodeURIComponent(code)}/communes?fields=nom&limit=10000`);
      if (res.ok) {
        const data = await res.json();
        for (const c of data) names.add((c.nom as string).toLowerCase());
      }
    } else if (type === 'region') {
      const resDept = await fetch(`${base}/regions/${encodeURIComponent(code)}/departements`);
      if (!resDept.ok) return [];
      const depts = (await resDept.json()) as { code: string }[];
      await Promise.all(
        (depts || []).map(async (d) => {
          const res = await fetch(`${base}/departements/${encodeURIComponent(d.code)}/communes?fields=nom&limit=10000`);
          if (res.ok) {
            const data = await res.json();
            for (const c of data) names.add((c.nom as string).toLowerCase());
          }
        })
      );
    }
  } catch (e) {
    console.error('Failed to resolve area cities:', e);
  }
  return Array.from(names);
}

/** Nom de ville d'une localisation « Ville, Région ». */
export const cityOf = (loc: string) => (loc || '').split(',')[0].trim().toLowerCase();
