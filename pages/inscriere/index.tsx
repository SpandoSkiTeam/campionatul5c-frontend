import { Alert, LinearProgress, Stack } from "@mui/material";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import RegistrationForm from "@/components/registration/RegistrationForm";
import RegistrationLayout, { RegistrationBackLink, RaceDetails, RaceLogo, windowDate } from "@/components/registration/RegistrationLayout";
import RegistrationConfirmation from "@/components/registration/RegistrationConfirmation";
import { useRegistrationSession } from "@/components/registration/RegistrationSession";
import { getPublicRace, getPublicRegulationUrl, listPublicRaces, register, RegistrationResponseError, type PublicRace } from "@/components/registration/registrationApi";
import styles from "@/components/registration/registration.module.css";

export default function RegistrationPage() {
  const router = useRouter();
  const raceId = typeof router.query.cursa === "string" ? router.query.cursa : undefined;
  return <RegistrationPageContent key={raceId ?? ""} raceId={raceId} ready={router.isReady} />;
}

function RegistrationPageContent({ raceId, ready }: { raceId?: string; ready: boolean }) {
  const router = useRouter();
  const [races, setRaces] = useState<PublicRace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"missing" | "unavailable">();
  const [loadedAt, setLoadedAt] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const { session, setSession } = useRegistrationSession();
  const [confirmed, setConfirmed] = useState<"redirecting" | "inline">();

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const request = raceId ? getPublicRace(raceId).then(race => [race]) : listPublicRaces();
    request.then(items => {
      if (active) { setRaces(items); setLoadedAt(Date.now()); }
    }).catch(problem => {
      if (active) setError(problem instanceof RegistrationResponseError && problem.status === 404 ? "missing" : "unavailable");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [ready, raceId, attempt]);

  if (confirmed === "redirecting") return <LinearProgress aria-label="Se încarcă confirmarea" />;
  if (confirmed && session) return <RegistrationConfirmation confirmation={session.confirmation} />;
  const selected = races.find(race => race.acceptingRegistrations && race.regulationVersion)
    ?? races[0];
  const canRegister = selected?.acceptingRegistrations && Boolean(selected.regulationVersion);
  const closedMessage = selected?.acceptingRegistrations
    ? "Înscrierea va fi disponibilă după publicarea regulamentului oficial."
    : selected && Date.parse(selected.opensAt) > loadedAt
      ? "Înscrierile urmează să se deschidă."
      : "Înscrierile s-au încheiat pentru această cursă.";

  function retry() {
    setError(undefined);
    setLoading(true);
    setAttempt(value => value + 1);
  }

  return (
    <RegistrationLayout title={selected ? `Înscriere la ${selected.name}` : "Înscriere"}>
      <div className={styles.grid}>
        <header className={styles.hero}>
          <RaceLogo race={selected} />
          <div className={styles.eyebrow}>Campionatul 5C</div>
          <h1>{selected ? selected.name : "Înscriere la concurs"}</h1>
          {selected && <>
            <RaceDetails race={selected} />
            <p className={styles.deadline}>
              {Date.parse(selected.closesAt) <= loadedAt ? "Înscrierile s-au închis pe " : "Înscrierile se închid pe "}<time dateTime={selected.closesAt}>{windowDate.format(new Date(selected.closesAt))}</time>.
            </p>
          </>}
        </header>
        <section className={`${styles.panel} ${styles.entryPanel}`} aria-labelledby="registration-heading">
          <div className={styles.formHeading}>
            <h2 id="registration-heading">Înscriere la cursă</h2>
            <RegistrationBackLink compact href={selected ? `/?cursa=${selected.id}` : "/"} label="Rezultate curse" />
          </div>
          <Stack spacing={2.5}>
            {loading && <LinearProgress aria-label="Se încarcă informațiile despre curse" />}
            {error && <Alert severity={error === "missing" ? "info" : "error"}>
              {error === "missing" ? "Cursa din acest link nu este disponibilă."
                : raceId ? "Formularul nu poate fi încărcat momentan." : "Cursele nu pot fi încărcate momentan."}
              {error === "unavailable" && <div className={styles.recovery}>
                <button type="button" className={styles.secondary} onClick={retry}>Încearcă din nou</button>
              </div>}
            </Alert>}
            {!loading && !error && !selected && <Alert severity="info">Momentan nu sunt curse cu înscrieri programate.</Alert>}
            {selected && <>
              {canRegister ? <>
                <p className={styles.intro}>Completează datele concurentului. Pentru minori, acordul parental se semnează la validarea înscrierii, în ziua cursei.</p>
                <RegistrationForm key={selected.id} raceDate={selected.raceDate} regulation={selected} submit={entry => register(selected.id, entry)}
                  onRegulationChanged={async () => {
                    const refreshed = await getPublicRace(selected.id);
                    if (!refreshed.regulationVersion || refreshed.regulationVersion === selected.regulationVersion) return false;
                    setRaces(current => current.map(race => race.id === selected.id ? refreshed : race));
                    return true;
                  }}
                  onConfirmed={async (receipt, entry) => {
                    const confirmation = { race: selected, ageGroup: receipt.ageGroup, confirmedAt: receipt.confirmedAt };
                    setSession({ confirmation, entry });
                    setConfirmed("redirecting");
                    const navigated = await router.replace("/inscriere/confirmare/").catch(() => false);
                    if (!navigated) setConfirmed("inline");
                  }} />
              </> : <>
                <Alert severity="info">{closedMessage}</Alert>
                {selected.hasPublicRegulation && <a className={styles.secondary} href={getPublicRegulationUrl(selected.id, selected.regulationVersion)}>Descarcă regulamentul (PDF)</a>}
              </>}
            </>}
          </Stack>
        </section>
      </div>
    </RegistrationLayout>
  );
}
