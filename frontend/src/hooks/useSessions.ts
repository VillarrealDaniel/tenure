import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { SessionRow } from '../types/domain';

const SIDEBAR_LIMIT = 10;

// Reads the current user's recent sessions directly from Supabase — RLS on
// the `sessions` table means this query can only ever return rows where
// user_id = auth.uid(), so there's no server-side filtering to write here.
// `refetch` is called after a new coaching session is created so the sidebar
// picks it up without any manual cache surgery.
export function useSessions() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('sessions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(SIDEBAR_LIMIT);
    setSessions((data as SessionRow[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { sessions, loading, refetch };
}
