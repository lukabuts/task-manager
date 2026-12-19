"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  clearOptionalLocalStorage,
  detectGpcSignal,
  readStorageConsent,
  saveStorageConsent,
} from "@/lib/legal/config";
import type { StorageConsentPreferences } from "@/types";

interface StorageConsentContextValue {
  hydrated: boolean;
  prefs: StorageConsentPreferences | null;
  decided: boolean;
  preferencesAllowed: boolean;
  gpcEnabled: boolean;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  acceptAll: () => StorageConsentPreferences;
  essentialOnly: () => StorageConsentPreferences;
  savePreferences: (allowOptional: boolean) => StorageConsentPreferences;
  clearOptionalCache: () => void;
}

const StorageConsentContext = createContext<StorageConsentContextValue>({
  hydrated: false,
  prefs: null,
  decided: true,
  preferencesAllowed: true,
  gpcEnabled: false,
  modalOpen: false,
  openModal: () => {},
  closeModal: () => {},
  acceptAll: () => ({
    version: "1.0.0",
    necessary: true,
    preferences: true,
    gpcDetected: false,
    updatedAt: "",
  }),
  essentialOnly: () => ({
    version: "1.0.0",
    necessary: true,
    preferences: false,
    gpcDetected: false,
    updatedAt: "",
  }),
  savePreferences: () => ({
    version: "1.0.0",
    necessary: true,
    preferences: true,
    gpcDetected: false,
    updatedAt: "",
  }),
  clearOptionalCache: () => {},
});

export function StorageConsentProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prefs, setPrefs] = useState<StorageConsentPreferences | null>(null);
  const [gpcEnabled, setGpcEnabled] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setPrefs(readStorageConsent());
    setGpcEnabled(detectGpcSignal());
    setHydrated(true);
  }, []);

  const openModal = useCallback(() => setModalOpen(true), []);
  const closeModal = useCallback(() => setModalOpen(false), []);

  const savePreferences = useCallback((allowOptional: boolean) => {
    const saved = saveStorageConsent(allowOptional);
    setPrefs(saved);
    setGpcEnabled(saved.gpcDetected);
    setModalOpen(false);
    return saved;
  }, []);

  const acceptAll = useCallback(() => savePreferences(true), [savePreferences]);
  const essentialOnly = useCallback(
    () => savePreferences(false),
    [savePreferences]
  );

  const clearOptionalCache = useCallback(() => {
    clearOptionalLocalStorage();
  }, []);

  const decided = prefs !== null;
  const preferencesAllowed = prefs ? prefs.preferences : true;

  return (
    <StorageConsentContext.Provider
      value={{
        hydrated,
        prefs,
        decided,
        preferencesAllowed,
        gpcEnabled,
        modalOpen,
        openModal,
        closeModal,
        acceptAll,
        essentialOnly,
        savePreferences,
        clearOptionalCache,
      }}
    >
      {children}
    </StorageConsentContext.Provider>
  );
}

export function useStorageConsent() {
  return useContext(StorageConsentContext);
}
