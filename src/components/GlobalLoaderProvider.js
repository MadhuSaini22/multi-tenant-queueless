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
        <div
          className="fixed inset-0 z-50 cursor-wait bg-black/15 backdrop-blur-[2px]"
          aria-live="polite"
          aria-busy="true"
        >
          <div className="absolute left-1/2 top-6 -translate-x-1/2 rounded-full border border-white/70 bg-white/90 px-4 py-2 shadow-xl shadow-black/10 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#176b5d]/20 border-t-[#176b5d]" />
              <span className="text-sm font-bold text-[#1b1b18]">Loading</span>
            </div>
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
