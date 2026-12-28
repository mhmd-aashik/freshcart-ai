"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { authClient } from "@/lib/auth/auth-client";

/**
 * Clears query caches when the authenticated user changes or signs out so
 * administrative server state cannot leak between identities in the same tab.
 */
export function AuthQueryCacheGuard() {
  const queryClient = useQueryClient();
  const { data, isPending } = authClient.useSession();
  const userId = data?.user?.id ?? null;
  const previousUserIdRef = useRef<string | null | undefined>(undefined);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      previousUserIdRef.current = userId;
      return;
    }

    if (previousUserIdRef.current !== userId) {
      previousUserIdRef.current = userId;
      void queryClient.cancelQueries();
      queryClient.clear();
    }
  }, [isPending, queryClient, userId]);

  return null;
}
