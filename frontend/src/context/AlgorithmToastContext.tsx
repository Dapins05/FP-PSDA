"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import type { AlgorithmTraceItem } from "@/types/listing";

type ToastEntry =
  | {
      id: number;
      kind: "timing";
      featureLabel: string;
      elapsedMs: number;
      tone: "loading" | "success";
    }
  | {
      id: number;
      kind: "notice";
      title: string;
      message: string;
      tone: "success" | "error" | "info";
    };

interface AlgorithmToastContextValue {
  latestToast: ToastEntry | null;
  pushLoaded: (
    loadedMs: number | undefined,
    featureLabel: string,
    tone?: "loading" | "success"
  ) => void;
  pushTrace: (
    items: AlgorithmTraceItem[] | undefined,
    featureLabel: string,
    tone?: "loading" | "success"
  ) => void;
  pushNotice: (
    title: string,
    message: string,
    tone?: "success" | "error" | "info"
  ) => void;
  dismissToast: () => void;
}

const AlgorithmToastContext =
  createContext<AlgorithmToastContextValue | null>(null);

export function AlgorithmToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [latestToast, setLatestToast] = useState<ToastEntry | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counterRef = useRef(0);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setLatestToast(null);
  }, []);

  const pushLoaded = useCallback(
    (
      loadedMs: number | undefined,
      featureLabel: string,
      tone: "loading" | "success" = "loading"
    ) => {
      if (typeof loadedMs !== "number" || !Number.isFinite(loadedMs)) return;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      counterRef.current += 1;
      setLatestToast({
        id: counterRef.current,
        kind: "timing",
        featureLabel,
        elapsedMs: loadedMs,
        tone,
      });
      timerRef.current = setTimeout(() => {
        setLatestToast(null);
        timerRef.current = null;
      }, 3600);
    },
    []
  );

  const pushTrace = useCallback(
    (
      items: AlgorithmTraceItem[] | undefined,
      featureLabel: string,
      tone: "loading" | "success" = "loading"
    ) => {
      if (!items || items.length === 0) return;
      const totalMs = items.reduce((sum, item) => sum + item.elapsedMs, 0);
      pushLoaded(totalMs, featureLabel, tone);
    },
    [pushLoaded]
  );

  const pushNotice = useCallback(
    (
      title: string,
      message: string,
      tone: "success" | "error" | "info" = "error"
    ) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      counterRef.current += 1;
      setLatestToast({
        id: counterRef.current,
        kind: "notice",
        title,
        message,
        tone,
      });
      timerRef.current = setTimeout(() => {
        setLatestToast(null);
        timerRef.current = null;
      }, 4200);
    },
    []
  );

  return (
    <AlgorithmToastContext.Provider
      value={{ latestToast, pushLoaded, pushTrace, pushNotice, dismissToast }}
    >
      {children}
    </AlgorithmToastContext.Provider>
  );
}

export function useAlgorithmToast(): AlgorithmToastContextValue {
  const ctx = useContext(AlgorithmToastContext);
  if (!ctx) {
    throw new Error(
      "useAlgorithmToast must be used inside AlgorithmToastProvider"
    );
  }
  return ctx;
}
