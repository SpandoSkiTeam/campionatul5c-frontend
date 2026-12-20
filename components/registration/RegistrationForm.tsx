import { Alert, TextField } from "@mui/material";
import DownloadOutlined from "@mui/icons-material/DownloadOutlined";
import { type FormEvent, useRef, useState } from "react";
import { getPublicRegulationUrl, RegistrationResponseError, type PublicRace, type Receipt, type Registration } from "./registrationApi";
import styles from "./registration.module.css";

const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest", dateStyle: "short" });

export default function RegistrationForm({ raceDate, regulation, submit, onConfirmed, onRegulationChanged }: {
  raceDate: string;
  regulation?: PublicRace;
  submit: (entry: Registration) => Promise<Receipt>;
  onConfirmed?: (receipt: Receipt, entry: Registration) => void;
  onRegulationChanged?: () => Promise<boolean>;
}) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consentError, setConsentError] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  const alert = useRef<HTMLDivElement>(null);
  const [year, month, day] = birthDate.split("-").map(Number);
  const eighteenthBirthday = year >= 1900 && year <= 9999 && new Date(Date.UTC(year + 18, month - 1, day));
  if (eighteenthBirthday && eighteenthBirthday.getUTCMonth() !== month - 1) eighteenthBirthday.setUTCDate(0);
  const minor = Boolean(eighteenthBirthday && eighteenthBirthday.toISOString().slice(0, 10) > raceDate);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    const sex = value("sex");
    if (sex !== "F" && sex !== "M") return;
    const nameFields = minor ? ["firstName", "lastName", "guardianName"] : ["firstName", "lastName"];
    const invalidName = nameFields.find(field => !/\p{L}/u.test(value(field)));
    if (invalidName) {
      setError(invalidName === "guardianName" ? "Introdu numele părintelui sau al tutorelui."
        : "Introdu un nume și un prenume care conțin litere.");
      (form.elements.namedItem(invalidName) as HTMLInputElement | null)?.focus();
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    setReceipt(undefined);
    try {
      const entry: Registration = {
        firstName: value("firstName"),
        lastName: value("lastName"),
        cnp: value("cnp"),
        birthDate: value("birthDate"),
        sex,
        guardianName: value("guardianName") || null,
        contactEmail: value("contactEmail"),
        contactPhone: value("contactPhone"),
        informationRead: fields.has("informationRead"),
        partnerProcessingAccepted: fields.has("partnerProcessingAccepted"),
        acceptedRegulationVersion: fields.has("regulationAccepted") ? regulation?.regulationVersion ?? undefined : undefined,
      };
      const result = await submit(entry);
      if (onConfirmed) onConfirmed(result, entry);
      else {
        form.reset();
        setBirthDate("");
        setReceipt(result);
      }
    } catch (problem) {
      if (problem instanceof RegistrationResponseError && problem.regulationChanged && onRegulationChanged) {
        const updated = await onRegulationChanged().catch(() => false);
        setError(updated ? "Regulamentul a fost actualizat. Descarcă și acceptă versiunea nouă. Datele completate au fost păstrate."
          : "Regulamentul nu a putut fi actualizat. Încearcă din nou. Datele completate au fost păstrate.");
      } else {
        setError(problem instanceof Error ? problem.message : "Înscrierea nu a putut fi confirmată.");
      }
      requestAnimationFrame(() => alert.current?.focus());
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const clearConsentError = () => setConsentError("");

  return (
    <form className={styles.form} method="post" onSubmit={onSubmit} autoComplete="off" aria-busy={busy}>
      {receipt && <Alert severity="success">Înscriere confirmată la {receipt.raceName}, categoria {receipt.ageGroup}.</Alert>}
      {error && <Alert ref={alert} tabIndex={-1} severity="error">{error}</Alert>}
      <fieldset className={styles.fieldset} disabled={busy}>
        <legend>Datele concurentului</legend>
        {regulation && <p className={styles.required}>Câmpurile marcate cu * sunt obligatorii.</p>}
        <div className={styles.fields}>
          <TextField name="lastName" autoComplete="section-racer family-name" label="Nume" fullWidth required slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField name="firstName" autoComplete="section-racer given-name" label="Prenume" fullWidth required slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField name="cnp" label="CNP" required fullWidth helperText="13 cifre, fără spații."
            slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{13}", maxLength: 13 } }} />
          <TextField name="birthDate" id="registration-birth-date" label="Data nașterii" type="date" required fullWidth value={birthDate}
            onChange={event => setBirthDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: "1900-01-01", max: localDate.format(new Date()) } }} />
          <TextField name="sex" label="Gen" id="registration-sex" select fullWidth required defaultValue=""
            className={styles.wide} slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}>
            <option value="">Alege genul</option>
            <option value="F">Feminin</option>
            <option value="M">Masculin</option>
          </TextField>
        </div>
      </fieldset>
      <fieldset className={styles.fieldset} disabled={busy}>
        <legend>Date de contact</legend>
        <div className={styles.fields}>
          <TextField className={styles.wide} name="guardianName" label="Nume părinte sau tutore" required={minor}
            helperText="Obligatoriu dacă participantul este minor în ziua cursei."
            slotProps={{ htmlInput: { maxLength: 120 } }} />
          <TextField name="contactEmail" label="E-mail" type="email" required autoComplete="email" slotProps={{ htmlInput: { maxLength: 254 } }} />
          <TextField name="contactPhone" label="Telefon" type="tel" required autoComplete="tel"
            helperText="Între 7 și 15 cifre. Poți folosi prefixul +40."
            slotProps={{ htmlInput: { maxLength: 40, pattern: String.raw`[ +\(\).\-]*(?:[0-9][ +\(\).\-]*){7,15}` } }} />
        </div>
      </fieldset>
      <fieldset className={`${styles.fieldset} ${styles.consent}`} disabled={busy} aria-label="Confirmări obligatorii">
        {regulation && <>
          <a href={getPublicRegulationUrl(regulation.id, regulation.regulationVersion)}><DownloadOutlined fontSize="small" />Descarcă regulamentul (PDF)</a>
          <label className={styles.check}>
            <input key={regulation.regulationVersion} type="checkbox" name="regulationAccepted" required
              onInvalid={() => setConsentError("Confirmă că ai citit și accepți regulamentul oficial.")}
              onChange={clearConsentError} />
            Am citit și sunt de acord cu regulamentul oficial.
          </label>
        </>}
        <label className={styles.check}>
          <input type="checkbox" name="informationRead" required
            onInvalid={() => setConsentError(current => current || "Confirmă că ai citit informațiile de înscriere.")}
            onChange={clearConsentError} />
          Am citit informațiile de înscriere.
        </label>
        <label className={styles.check}>
          <input type="checkbox" name="partnerProcessingAccepted" required
            onInvalid={() => setConsentError(current => current || "Confirmă acordul pentru prelucrarea datelor.")}
            onChange={clearConsentError} />
          Sunt de acord ca ACS Spando să transmită partenerilor și sponsorilor implicați în organizarea cupei datele participantului necesare activității fiecăruia și ca aceștia să le folosească exclusiv pentru desfășurarea cupei, inclusiv pentru cronometrare, clasamente și premii.
        </label>
        {consentError && <p className={styles.consentError} role="alert">{consentError}</p>}
      </fieldset>
      <button className={styles.primary} type="submit" disabled={busy}>{busy ? "Se confirmă înscrierea…" : "Confirmă înscrierea"}</button>
    </form>
  );
}
