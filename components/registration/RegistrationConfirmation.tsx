import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import { Alert, LinearProgress } from "@mui/material";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { enqueueErrorSnackbar, enqueueSuccessSnackbar } from "@/components/Snackbar";
import RegistrationLayout, { RaceDetails, RaceLogo, windowDate } from "./RegistrationLayout";
import { getPublicRace, getPublicRegulationUrl, listPublicRaces, register, RegistrationResponseError, type PublicRace } from "./registrationApi";
import { useRegistrationSession, type Confirmation } from "./RegistrationSession";
import styles from "./registration.module.css";

const calendarDateTime = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
const bucharest = new Intl.DateTimeFormat("en", { timeZone: "Europe/Bucharest", timeZoneName: "longOffset" });

export function readConfirmation(stored: string | null): Confirmation | null {
  if (!stored) return null;
  try {
    const value = JSON.parse(stored);
    const race = value?.race;
    if (typeof race?.id !== "string" || !race.id || !/^[\w-]+$/.test(race.id) ||
        typeof race.name !== "string" || !race.name.trim() ||
        typeof race.raceDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(race.raceDate) ||
        !Number.isFinite(Date.parse(race.raceDate)) || new Date(race.raceDate).toISOString().slice(0, 10) !== race.raceDate ||
        (race.startTime != null && (typeof race.startTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(race.startTime))) ||
        (race.location != null && typeof race.location !== "string") ||
        (race.logoUrl != null && typeof race.logoUrl !== "string") ||
        typeof value.ageGroup !== "string" || !value.ageGroup.trim() ||
        typeof value.confirmedAt !== "string" || !Number.isFinite(Date.parse(value.confirmedAt))) return null;
    if (value.additional && (typeof value.additional !== "object" || Array.isArray(value.additional) ||
        Object.values(value.additional).some(group => typeof group !== "string" || !group.trim()))) {
      delete value.additional;
    }
    return value;
  } catch {
    return null;
  }
}

function calendarFile(race: PublicRace, confirmedAt: string) {
  const next = new Date(race.raceDate);
  next.setUTCDate(next.getUTCDate() + 1);
  const compact = (value: string) => value.replaceAll("-", "");
  const escape = (value: string) => value.replaceAll("\\", "\\\\").replace(/\r\n|\r|\n/g, "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
  const start = race.startTime ? `Start la ${race.startTime.slice(0, 5)}, ora României.` : "Ora de start va fi comunicată de organizator.";
  let dates = [`DTSTART;VALUE=DATE:${compact(race.raceDate)}`, `DTEND;VALUE=DATE:${compact(next.toISOString().slice(0, 10))}`];
  if (race.startTime) {
    const localStart = `${race.raceDate}T${race.startTime.slice(0, 5)}:00`;
    const offset = bucharest.formatToParts(new Date(`${localStart}Z`)).find(part => part.type === "timeZoneName")?.value.slice(3);
    if (offset) dates = [`DTSTART:${calendarDateTime(new Date(localStart + offset))}`];
  }
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Campionatul 5C//Inscriere//RO", "BEGIN:VEVENT",
    `UID:${race.id}@campionatul5c.ro`,
    `DTSTAMP:${calendarDateTime(new Date(confirmedAt))}`,
    ...dates,
    `SUMMARY:${escape(race.name)}`,
    `DESCRIPTION:${escape(start)}`,
    ...(race.location ? [`LOCATION:${escape(race.location)}`] : []),
    "END:VEVENT", "END:VCALENDAR", "",
  ];
  const encoder = new TextEncoder();
  const folded = lines.map(line => {
    let chunks = "";
    let width = 0;
    for (const character of line) {
      const bytes = encoder.encode(character).length;
      if (width + bytes > 75) {
        chunks += "\r\n ";
        width = 1;
      }
      chunks += character;
      width += bytes;
    }
    return chunks;
  });
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(folded.join("\r\n"))}`;
}

function ExtraRace({ initial, ageGroup }: { initial: PublicRace; ageGroup?: string }) {
  const { session, confirmExtra } = useRegistrationSession();
  const [race, setRace] = useState(initial);
  const [busy, setBusy] = useState(false);
  const version = race.regulationVersion;
  const open = race.acceptingRegistrations && Boolean(version);

  async function signUp() {
    if (!session || !open || !version || busy || ageGroup) return;
    setBusy(true);
    try {
      const receipt = await register(race.id, { ...session.entry, acceptedRegulationVersion: version });
      confirmExtra(race.id, receipt.ageGroup);
      enqueueSuccessSnackbar(`Înscriere confirmată la ${race.name}`, `Categoria ${receipt.ageGroup}`);
    } catch (problem) {
      let message = problem instanceof Error ? problem.message : "Încearcă din nou.";
      if (problem instanceof RegistrationResponseError && problem.regulationChanged) {
        const updated = await getPublicRace(race.id).catch(() => undefined);
        if (updated) setRace(updated);
        message = updated?.regulationVersion && updated.regulationVersion !== version
          ? "Regulamentul s-a schimbat. Citește noua versiune înainte de a confirma din nou."
          : "Regulamentul actual nu este disponibil. Încearcă din nou mai târziu.";
      }
      enqueueErrorSnackbar(`Înscriere nereușită la ${race.name}`, message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={styles.raceCard}>
      <RaceLogo race={race} />
      <h3>{race.name}</h3>
      <RaceDetails race={race} />
      {ageGroup ? <div className={styles.confirmed}>
        <CheckCircleOutlined /> Înscriere confirmată, categoria {ageGroup}
      </div> : <>
        <p>Înscrieri până la <time dateTime={race.closesAt}>{windowDate.format(new Date(race.closesAt))}</time></p>
        {!open && <p>{race.acceptingRegistrations ? "În așteptarea regulamentului oficial." : "Înscrierile nu sunt deschise."}</p>}
        {open && !session && <Link className={styles.secondary} href={`/inscriere/?cursa=${encodeURIComponent(race.id)}`}
          aria-label={`Completează formularul pentru ${race.name}`}>Completează formularul</Link>}
        {open && session && <div className={styles.extraAction}>
          <small id={`consent-${race.id}`}>
            Prin înscriere accepți <a href={getPublicRegulationUrl(race.id, version)} target="_blank" rel="noopener noreferrer">regulamentul cursei (PDF)</a> și
            reconfirmi acordul pentru prelucrarea datelor.
          </small>
          <button type="button" className={styles.primary} onClick={signUp} disabled={busy}
            aria-label={`Înscrie-te și la ${race.name}`} aria-describedby={`consent-${race.id}`}>
            {busy ? "Se confirmă înscrierea…" : "Înscrie-te"}
          </button>
        </div>}
      </>}
    </article>
  );
}

export default function RegistrationConfirmation({ confirmation }: { confirmation: Confirmation }) {
  const { session } = useRegistrationSession();
  const { race, ageGroup, confirmedAt } = confirmation;
  const heading = useRef<HTMLHeadingElement>(null);
  const [races, setRaces] = useState<PublicRace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const calendar = calendarFile(race, confirmedAt);

  useEffect(() => {
    heading.current?.focus();
    let active = true;
    listPublicRaces().then(items => {
      const now = Date.now();
      if (active) setRaces(items.filter(item => item.id !== race.id && Date.parse(item.closesAt) > now));
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [race]);

  return (
    <RegistrationLayout title="Înscriere confirmată" back={{ href: `/?cursa=${race.id}`, label: "Rezultate curse" }}>
      <section className={styles.success} aria-labelledby="confirmation-heading">
        <div>
          <div className={`${styles.eyebrow} ${styles.confirmed}`}><CheckCircleOutlined /> Campionatul 5C</div>
          <h1 id="confirmation-heading" ref={heading} tabIndex={-1}>Înscriere confirmată</h1>
          <p>Te-ai înscris la <strong>{race.name}</strong>, categoria <strong>{ageGroup}</strong>.</p>
        </div>
        <RaceLogo race={race} />
        <div className={styles.successInfo}>
          <div><RaceDetails race={race} /></div>
          <div className={styles.calendarAction}>
            <a className={styles.primary} href={calendar} download="cursa-campionatul-5c.ics" aria-describedby="calendar-help">
            <CalendarMonthOutlined fontSize="small" />Adaugă în calendar
            </a>
            <small id="calendar-help">Deschide fișierul .ics descărcat ca să salvezi cursa.</small>
          </div>
        </div>
      </section>
      <section className={styles.others} aria-labelledby="other-races">
        <div className={styles.panel}>
          <h2 id="other-races">Alte curse</h2>
          {loading && <LinearProgress aria-label="Se încarcă alte curse" />}
          {error && <Alert severity="info">Lista curselor nu a putut fi încărcată. <Link href="/inscriere/">Vezi formularul de înscriere</Link></Alert>}
          {!loading && !error && races.length === 0 && <p className={styles.intro}>Momentan nu sunt alte curse cu înscrieri deschise sau programate.</p>}
          {races.some(other => other.acceptingRegistrations && other.regulationVersion && !confirmation.additional?.[other.id]) &&
            <p className={styles.intro}>{session ? "Te poți înscrie și la aceste curse cu aceleași date."
              : "După reîncărcarea paginii, trebuie să completezi din nou datele concurentului."}</p>}
          {races.length > 0 && <div className={styles.cards}>
            {races.map(other => <ExtraRace key={other.id} initial={other} ageGroup={confirmation.additional?.[other.id]} />)}
          </div>}
        </div>
      </section>
    </RegistrationLayout>
  );
}
