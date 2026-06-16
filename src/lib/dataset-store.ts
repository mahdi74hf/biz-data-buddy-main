export type Dataset = {
  fileName: string;
  sheetName: string;
  columns: string[];
  rows: Record<string, unknown>[];
  uploadedAt: number;
};

const DATASET_KEY = "commerce-agent:dataset";
const ADMIN_KEY = "commerce-agent:admin-session";

export function loadDataset(): Dataset | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DATASET_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Dataset;
  } catch {
    return null;
  }
}

export function saveDataset(d: Dataset) {
  localStorage.setItem(DATASET_KEY, JSON.stringify(d));
  window.dispatchEvent(new CustomEvent("dataset-changed"));
}

export function deleteDataset() {
  localStorage.removeItem(DATASET_KEY);
  window.dispatchEvent(new CustomEvent("dataset-changed"));
}

export function isAdmin(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(ADMIN_KEY) === "1";
}

export function setAdmin(v: boolean) {
  if (v) sessionStorage.setItem(ADMIN_KEY, "1");
  else sessionStorage.removeItem(ADMIN_KEY);
}
