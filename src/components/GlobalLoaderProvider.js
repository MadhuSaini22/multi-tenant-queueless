"use client";

import { createContext, useContext, useMemo, useState } from "react";

const LoaderContext = createContext(null);

export function GlobalLoaderProvider({ children }) {
  const [pendingCount, setPendingCount] = useState(0);
  const loading = pendingCount > 0;

  const value = useMemo(() => ({
    start() {
      setPendingCount((count) => count + 1);
    },
    stop() {
      setPendingCount((count) => Math.max(0, count - 1));
    },
  }), []);

  return (
    <LoaderContext.Provider value={value}>
      {children}
      {loading && (
        <div className="fixed inset-0 z-50 grid cursor-wait place-items-center bg-[#f7f5ef]/80 backdrop-blur-sm" aria-live="polite" aria-busy="true">
          <div className="panel flex min-w-72 items-center gap-4 p-5">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#176b5d]/25 border-t-[#176b5d]" />
            <span>
              <span className="block text-sm font-black">Working...</span>
              <span className="block text-sm text-black/55">Please wait for the request to finish.</span>
            </span>
          </div>
        </div>
      )}
    </LoaderContext.Provider>
  );
}

export function useGlobalLoader() {
  const context = useContext(LoaderContext);
  if (!context) {
    throw new Error("useGlobalLoader must be used inside GlobalLoaderProvider");
  }
  return context;
}
