import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import { Alert, LinearProgress } from "@mui/material";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import RegistrationLayout, { RaceDetails, RaceLogo, windowDate } from "./RegistrationLayout";
import { listPublicRaces, type PublicRace } from "./registrationApi";
import styles from "./registration.module.css";

export const confirmationKey = "campionatul5c-registration";
export type Confirmation = { race: PublicRace; ageGroup: string; confirmedAt: string };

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

export default function RegistrationConfirmation({ confirmation }: { confirmation: Confirmation }) {
  const { race, ageGroup, confirmedAt } = confirmation;
  const heading = useRef<HTMLHeadingElement>(null);
  const [races, setRaces] = useState<{ race: PublicRace; upcoming: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const calendar = calendarFile(race, confirmedAt);

  useEffect(() => {
    heading.current?.focus();
    let active = true;
    listPublicRaces().then(items => {
      const now = Date.now();
      if (active) setRaces(items.filter(item => item.id !== race.id && Date.parse(item.closesAt) > now)
        .map(item => ({ race: item, upcoming: Date.parse(item.opensAt) > now })));
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [race]);

  return (
    <RegistrationLayout title="Înscriere confirmată" back={{ href: "/", label: "Rezultate curse" }}>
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
          {races.length > 0 && <div className={styles.cards}>
            {races.map(({ race: other, upcoming }) => {
              const open = other.acceptingRegistrations && other.regulationVersion;
              return <article className={styles.raceCard} key={other.id}>
                <RaceLogo race={other} />
                <h3>{other.name}</h3>
                <RaceDetails race={other} />
                <p>
                  {!open && <>{upcoming ? "Înscrierile urmează să se deschidă." : "În așteptarea regulamentului oficial"}<br /></>}
                  Înscrieri până la <time dateTime={other.closesAt}>{windowDate.format(new Date(other.closesAt))}</time>
                </p>
                <Link className={styles.secondary} href={`/inscriere/?cursa=${encodeURIComponent(other.id)}`}
                  aria-label={`${open ? "Înscrie-te la" : "Vezi detalii despre"} ${other.name}`}>{open ? "Înscrie-te" : "Vezi detalii"}</Link>
              </article>;
            })}
          </div>}
        </div>
      </section>
    </RegistrationLayout>
  );
}
