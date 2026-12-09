import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import Head from "next/head";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicRace } from "./registrationApi";
import styles from "./registration.module.css";

export const raceDate = new Intl.DateTimeFormat("ro-RO", { dateStyle: "long", timeZone: "Europe/Bucharest" });
export const windowDate = new Intl.DateTimeFormat("ro-RO", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Bucharest",
});

export function RaceLogo({ race }: { race?: PublicRace }) {
  const logo = race?.logoUrl;
  const source = logo && /^(https?:\/\/|data:image\/webp;base64,)/i.test(logo) ? logo : "/images/LogoSpando.png";
  return (
    // Logos may be configured at runtime, including uploaded WebP data URLs.
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.logo} src={source} alt={source === logo ? `Logo ${race?.name}` : "Spando Ski Team"}
      onError={event => {
        if (event.currentTarget.getAttribute("src") !== "/images/LogoSpando.png") {
          event.currentTarget.src = "/images/LogoSpando.png";
          event.currentTarget.alt = "Spando Ski Team";
        }
      }} />
  );
}

export function RaceDetails({ race }: { race: PublicRace }) {
  return (
    <ul className={styles.details}>
      <li><CalendarMonthOutlined aria-hidden="true" fontSize="small" />
        <time dateTime={race.raceDate}>{raceDate.format(new Date(race.raceDate))}</time>
      </li>
      {race.startTime && <li><ScheduleOutlined aria-hidden="true" fontSize="small" />
        <span>Start <time dateTime={race.startTime.slice(0, 5)}>{race.startTime.slice(0, 5)}</time></span>
      </li>}
      {race.location && <li><LocationOnOutlined aria-hidden="true" fontSize="small" />{race.location}</li>}
    </ul>
  );
}

type BackDestination = { href: string; label: string };

export function RegistrationBackLink({ href, label, compact = false }: BackDestination & { compact?: boolean }) {
  return (
    <nav aria-label="Navigare înscrieri">
      <Link className={compact ? styles.inlineBack : styles.back} href={href}>
        <ArrowBackRounded aria-hidden="true" fontSize="small" />{label}
      </Link>
    </nav>
  );
}

export default function RegistrationLayout({ title, back, children }: {
  title: string;
  back?: BackDestination;
  children: ReactNode;
}) {
  return (
    <main className={styles.page} lang="ro">
      <Head><title>{`${title} · Campionatul 5C`}</title></Head>
      <div className={styles.shell}>
        {back && <RegistrationBackLink {...back} />}
        {children}
      </div>
    </main>
  );
}
