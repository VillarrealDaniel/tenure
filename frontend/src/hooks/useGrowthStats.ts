import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { CATEGORIES, type Category } from '../types/domain';

export interface GrowthStats {
  // Sessions per category, ever. A tile "unlocks" at >= 1; the count itself
  // is only surfaced in the UI once it's noteworthy (see GrowthPanel).
  categoryCounts: Record<Category, number>;
}

function emptyCounts(): Record<Category, number> {
  return { strategy: 0, priorities: 0, relationships: 0, process: 0, reflection: 0 };
}

// Growth panel data is derived entirely from the `sessions` table — no
// separate stats table to keep in sync.
export function useGrowthStats() {
  const [stats, setStats] = useState<GrowthStats>({ categoryCounts: emptyCounts() });
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setLoading(true);

    // One query, counted client-side — at a personal-coaching scale (tens to
    // hundreds of rows per user) this is simpler than a grouped SQL view.
    const { data: categoryRows } = await supabase.from('sessions').select('category');

    const categoryCounts = emptyCounts();
    for (const row of categoryRows ?? []) {
      const category = row.category as Category;
      if (CATEGORIES.includes(category)) {
        categoryCounts[category] += 1;
      }
    }

    setStats({ categoryCounts });
    setLoading(false);
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { stats, loading, refetch };
}
