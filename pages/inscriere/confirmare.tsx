import { Alert, LinearProgress } from "@mui/material";
import Link from "next/link";
import { useEffect, useState } from "react";
import RegistrationConfirmation, { confirmationKey, readConfirmation, type Confirmation } from "@/components/registration/RegistrationConfirmation";
import RegistrationLayout from "@/components/registration/RegistrationLayout";
import styles from "@/components/registration/registration.module.css";

export default function ConfirmationPage() {
  const [confirmation, setConfirmation] = useState<Confirmation | null>();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setConfirmation(readConfirmation(sessionStorage.getItem(confirmationKey)));
      } catch {
        setConfirmation(null);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  if (confirmation) return <RegistrationConfirmation confirmation={confirmation} />;
  return <RegistrationLayout title="Confirmare înscriere" back={{ href: "/inscriere/", label: "Înscrieri" }}>
    <section className={styles.panel}>
      {confirmation === undefined ? <LinearProgress aria-label="Se încarcă confirmarea" /> :
        <Alert severity="info">Nu există o confirmare în această sesiune. <Link href="/inscriere/">Vezi cursele disponibile</Link></Alert>}
    </section>
  </RegistrationLayout>;
}
