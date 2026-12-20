import { Alert, LinearProgress } from "@mui/material";
import Link from "next/link";
import { useEffect, useState } from "react";
import RegistrationConfirmation, { readConfirmation } from "@/components/registration/RegistrationConfirmation";
import RegistrationLayout from "@/components/registration/RegistrationLayout";
import { confirmationKey, useRegistrationSession, type Confirmation } from "@/components/registration/RegistrationSession";
import styles from "@/components/registration/registration.module.css";

export default function ConfirmationPage() {
  const { session } = useRegistrationSession();
  const [confirmation, setConfirmation] = useState<Confirmation | null>();
  useEffect(() => {
    if (session) return;
    const frame = requestAnimationFrame(() => {
      try {
        setConfirmation(readConfirmation(sessionStorage.getItem(confirmationKey)));
      } catch {
        setConfirmation(null);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [session]);
  const receipt = session?.confirmation ?? confirmation;
  if (receipt) return <RegistrationConfirmation confirmation={receipt} />;
  return <RegistrationLayout title="Confirmare înscriere" back={{ href: "/inscriere/", label: "Înscrieri" }}>
    <section className={styles.panel}>
      {confirmation === undefined ? <LinearProgress aria-label="Se încarcă confirmarea" /> :
        <Alert severity="info">Nu există o confirmare în această sesiune. <Link href="/inscriere/">Vezi cursele disponibile</Link></Alert>}
    </section>
  </RegistrationLayout>;
}
