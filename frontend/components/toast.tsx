"use client";

import { useState, useCallback } from "react";

type Toast = {
  id: string;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  type?: "default" | "success" | "error";
};

const TOAST_LIMIT = 1;
const TOAST_REMOVE_DELAY = 3000000;

const timeoutIds = new Map<string, NodeJS.Timeout>();

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  function toast({ title, description, action, type = "default" }: Omit<Toast, "id">) {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast: Toast = { id, title, description, type };
    setToasts((prev) => {
      const next = [newToast, ...prev].filter(
        (t, i, arr) => arr.findIndex((t2) => t2.id === t.id) === i
      );
      return next.length > TOAST_LIMIT ? next.slice(0, TOAST_LIMIT) : next;
    });

    // Auto-remove after delay
    timeoutIds.set(id, setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, TOAST_REMOVE_DELAY));

    return id;
  }

  function dismiss(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    clearTimeout(timeoutIds.get(id) as NodeJS.Timeout);
    timeoutIds.delete(id);
  }

  function dismissAll() {
    setToasts([]);
    timeoutIds.forEach((id) => clearTimeout(id));
    timeoutIds.clear();
  }

  return { toast, dismiss, dismissAll, toasts };
}

export { useToast, type Toast };