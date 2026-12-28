"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";

import { createQueryClient } from "@/lib/api/query-client";

import { AuthQueryCacheGuard } from "./auth-query-cache-guard";
import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

export type QueryProviderProps = {
  children: ReactNode;
};

export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState<QueryClient>(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthQueryCacheGuard />
      {children}
    </QueryClientProvider>
  );
}
