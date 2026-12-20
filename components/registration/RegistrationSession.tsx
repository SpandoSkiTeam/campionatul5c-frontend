import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { PublicRace, Registration } from "./registrationApi";

export const confirmationKey = "campionatul5c-registration";
export type Confirmation = {
  race: PublicRace;
  ageGroup: string;
  confirmedAt: string;
  additional?: Record<string, string>;
};

type Session = { confirmation: Confirmation; entry: Registration };
const RegistrationContext = createContext<{
  session?: Session;
  setSession: (session: Session) => void;
  confirmExtra: (raceId: string, ageGroup: string) => void;
} | null>(null);

// Keep the CNP and contact details in memory only, across the two registration pages.
export function RegistrationSession({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>();
  useEffect(() => {
    if (!session) return;
    try {
      sessionStorage.setItem(confirmationKey, JSON.stringify(session.confirmation));
    } catch { /* The in-memory confirmation also works when storage is disabled. */ }
  }, [session]);

  function confirmExtra(raceId: string, ageGroup: string) {
    setSession(current => {
      if (!current || current.entry !== session?.entry) return current;
      const additional = { ...current.confirmation.additional, [raceId]: ageGroup };
      return { ...current, confirmation: { ...current.confirmation, additional } };
    });
  }

  return <RegistrationContext.Provider value={{ session, setSession, confirmExtra }}>{children}</RegistrationContext.Provider>;
}

export function useRegistrationSession() {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error("Missing registration session");
  return context;
}
