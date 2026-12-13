import { Alert, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from "@mui/material";
import { type FormEvent, useRef, useState } from "react";
import { closeSnackbar, enqueueSnackbar } from "notistack";
import { getRaceRegistrationUrl, type BirthYearGroup, type RaceDraft, type Season, type StaffRace } from "@/components/registration/registrationApi";
import { enqueueErrorSnackbar, enqueueSuccessSnackbar } from "@/components/Snackbar";
import BirthYearGroupFields from "./BirthYearGroupFields";
import RaceLogoField from "./RaceLogoField";
import OfficialRaceFields, { officialRaceInput } from "./OfficialRaceFields";
import { staffRequest } from "./staffApi";

const panel = { p: { xs: 1.5, sm: 2.5 }, border: "1px solid", borderColor: "divider", borderRadius: 2 };

export function SeasonSettingsForm({ seasons, onSave, onDirty }: {
  seasons: Season[];
  onSave: (season: Season) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [year, setYear] = useState(() => seasons[0]?.year ?? new Date().getFullYear());
  const [groups, setGroups] = useState<BirthYearGroup[]>(seasons[0]?.ageGroups ?? []);
  const dirty = groups !== (seasons.find(season => season.year === year)?.ageGroups ?? groups) ||
    (!seasons.some(season => season.year === year) && groups.length > 0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    const notification = enqueueSnackbar("Se salvează setările sezonului și se actualizează regulamentele afectate.", {
      variant: "info", title: "Setări sezon", persist: true,
    });
    try {
      const path = `races/seasons/${year}`;
      const { affectedParticipants: countAffected } = await staffRequest<{ affectedParticipants: number }>(path, { ageGroups: groups, previewOnly: true });
      if (countAffected > 0 && !window.confirm(countAffected === 1
        ? "Un participant va fi realocat în altă categorie. Continui?"
        : `${countAffected} participanți vor fi realocați în alte categorii. Continui?`)) return;
      const season = await staffRequest<Season & { updatedRegulations: number }>(path, { ageGroups: groups, confirmedParticipants: countAffected });
      onSave(season);
      onDirty(false);
      setGroups(season.ageGroups);
      const count = season.updatedRegulations;
      const result = count === 1 ? "Un regulament a fost actualizat și republicat."
        : count > 1 ? `${count} regulamente au fost actualizate și republicate.`
        : "Niciun regulament publicat nu a necesitat actualizare.";
      const confirmation = `Setările sezonului ${year} au fost salvate. ${result}`;
      setMessage(confirmation);
      enqueueSuccessSnackbar("Setări sezon", confirmation);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Salvarea nu a reușit.");
    } finally {
      closeSnackbar(notification);
      setBusy(false);
    }
  }

  return (
    <Stack component="form" onSubmit={save} spacing={2}>
      <Typography component="h2" variant="h6">Categorii pe sezon</Typography>
      {message && <Alert severity="success">{message}</Alert>}
      <TextField type="number" label="An sezon" value={year || ""} required disabled={busy}
        slotProps={{ htmlInput: { min: 1900, max: 2199 } }} onChange={event => {
          if (dirty && !window.confirm("Schimbi sezonul și renunți la modificările nesalvate?")) return;
          const next = Number(event.target.value);
          onDirty(false);
          setYear(next);
          setGroups(seasons.find(season => season.year === next)?.ageGroups ?? []);
          setMessage("");
        }} />
      <Typography variant="body2" color="text.secondary">
        Anii sunt inclusivi. Pentru „2005 și mai în vârstă”, completează doar „Până la anul”. Pentru „2018 și mai tineri”, completează doar „De la anul”.
      </Typography>
      <BirthYearGroupFields groups={groups} onChange={next => { setGroups(next); onDirty(true); }} year={year} disabled={busy} />
      {groups.length > 0 && ["F", "M"].map(sex => {
        const label = sex === "F" ? "Feminin" : "Masculin";
        const ranges = groups.filter(g => g.sex === sex || g.sex === "ANY")
          .map(g => [g.earliestBirthYear ?? 1700, g.latestBirthYear ?? year]).sort((a, b) => a[0] - b[0]);
        let next = 1700;
        let issue = "";
        for (const [start, end] of ranges) {
          if (start > end || start < 1700 || end > year) issue = "Interval invalid.";
          else if (start < next) issue = `Suprapunere la anul ${start}.`;
          else if (start > next) issue = `Ani neacoperiți: ${next} - ${start - 1}.`;
          if (issue) break;
          next = end + 1;
        }
        if (!issue && next <= year) issue = `Ani neacoperiți: ${next} - ${year}.`;
        return <Alert key={sex} severity={issue ? "warning" : "success"}>{label}: {issue || "Toți anii sunt acoperiți, fără suprapuneri."}</Alert>;
      })}
      {error && <Alert severity="error">{error}</Alert>}
      <Button type="submit" variant="contained" disabled={busy}>{busy ? "Se salvează…" : "Salvează categoriile sezonului"}</Button>
    </Stack>
  );
}

export default function RaceSettingsForm({ race, seasons, onSave, onCancel, onDirty }: {
  race?: StaffRace;
  seasons: Season[];
  onSave: (race: StaffRace) => void;
  onCancel: () => void;
  onDirty: (dirty: boolean) => void;
}) {
  const errorRef = useRef<HTMLDivElement>(null);
  const savedRaceDate = race?.raceDate ?? "";
  const [raceDate, setRaceDate] = useState(savedRaceDate);
  const [lockRaceDate, setLockRaceDate] = useState(true);
  const [seasonYear, setSeasonYear] = useState(race?.seasonYear ?? seasons[0]?.year ?? new Date().getFullYear());
  const [logo, setLogo] = useState(race?.logoUrl ?? "");
  const [processingLogo, setProcessingLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const seasonLocked = race?.ageGroupsLocked ?? false;
  const raceDateLocked = seasonLocked && lockRaceDate;
  const allowDateChangeAfterOpening = seasonLocked && !lockRaceDate;
  const hasSeasonGroups = seasons.some(season => season.year === seasonYear && season.ageGroups.length > 0);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || processingLogo) return;
    const data = new FormData(event.currentTarget);
    const time = (field: string) => {
      const value = String(data.get(field) ?? "");
      return value ? `${value}:00` : null;
    };
    const payload: RaceDraft & { allowDateChangeAfterOpening: boolean } = {
      name: String(data.get("name")).trim(),
      logoUrl: logo.trim() || null,
      raceDate: raceDateLocked ? savedRaceDate : raceDate,
      allowDateChangeAfterOpening,
      seasonYear,
      opensAt: String(data.get("opensAt")) || null,
      closesAt: String(data.get("closesAt")) || null,
      schedule: {
        startTime: time("startTime"),
        validationStart: time("validationStart"),
        validationEnd: time("validationEnd"),
      },
      official: officialRaceInput(data),
    };
    setBusy(true);
    setError("");
    const notification = enqueueSnackbar("Se salvează configurația cursei.", {
      variant: "info", title: "Regulament", persist: true,
    });
    try {
      onSave(await staffRequest<StaffRace>(race ? `races/${race.id}` : "races", payload));
      onDirty(false);
      enqueueSuccessSnackbar("Configurare cursă", "Configurația cursei a fost salvată.");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Cursa nu a putut fi salvată.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      closeSnackbar(notification);
      setBusy(false);
    }
  }

  return (
    <Stack component="form" onSubmit={save} onChange={() => onDirty(true)} spacing={2} aria-busy={busy}>
      <Stack component="section" spacing={2} sx={panel}>
        <Typography variant="h6" component="h3">Datele cursei</Typography>
        <TextField name="name" label="Numele cursei" defaultValue={race?.name ?? ""} required slotProps={{ htmlInput: { maxLength: 120 } }} />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField name="raceDate" label="Data cursei" type="date" value={raceDateLocked ? savedRaceDate : raceDate}
            onChange={event => setRaceDate(event.target.value)}
            required disabled={raceDateLocked} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
          <TextField type="number" label="Sezon" value={seasonYear || ""} required disabled={seasonLocked}
            onChange={event => setSeasonYear(Number(event.target.value))}
            slotProps={{ htmlInput: { min: 1900, max: 2199, step: 1 } }} fullWidth />
        </Stack>
        {seasonLocked && (
          <FormControlLabel label="Blochează modificarea datei cursei"
            control={<Checkbox checked={lockRaceDate} disabled={busy}
              onChange={(_, checked) => setLockRaceDate(checked)} />} />
        )}
        {allowDateChangeAfterOpening && (
          <Alert severity="warning">Dacă schimbi data cursei, trebuie să anunți participanții deja înscriși.</Alert>
        )}
        <Typography variant="body2" color="text.secondary">
          {hasSeasonGroups ? `Cursa folosește categoriile din sezonul ${seasonYear}.`
            : "Configurează categoriile în Setări sezon înainte de a programa înscrierile."}
          {seasonLocked && " Sezonul rămâne fix după deschiderea înscrierilor."}
        </Typography>
        <RaceLogoField value={logo} onChange={value => { setLogo(value); onDirty(true); }} onProcessing={setProcessingLogo} disabled={busy || processingLogo} />
        <TextField name="photoAlbumUrl" label="Link album foto" type="url" defaultValue={race?.official?.photoAlbumUrl ?? ""}
          slotProps={{ htmlInput: { maxLength: 2048 } }} />
      </Stack>
      <Stack component="section" spacing={2} sx={panel}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <Typography variant="h6" component="h3">Înscrieri</Typography>
          {race && <Button type="button" onClick={async () => {
            try {
              await navigator.clipboard.writeText(getRaceRegistrationUrl(race.id));
              enqueueSuccessSnackbar("Înscrieri", "Linkul de înscriere a fost copiat.");
            } catch { enqueueErrorSnackbar("Înscrieri", "Linkul nu a putut fi copiat."); }
          }}>Copiază linkul de înscriere</Button>}
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField name="opensAt" label="Deschidere înscrieri" type="datetime-local"
            defaultValue={race?.opensAt?.slice(0, 16) ?? ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
          <TextField name="closesAt" label="Închidere înscrieri" type="datetime-local"
            defaultValue={race?.closesAt?.slice(0, 16) ?? ""} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        </Stack>
        <Typography variant="body2" color="text.secondary">
          Orele sunt în ora României. Lasă deschiderea necompletată pentru a salva o schiță.
        </Typography>
      </Stack>
      <OfficialRaceFields official={race?.official} schedule={race?.schedule} />
      {error && <Alert ref={errorRef} tabIndex={-1} severity="error">{error}</Alert>}
      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", flexWrap: "wrap", position: "sticky",
        bottom: 0, zIndex: 2, py: 1.5, bgcolor: "background.paper", borderTop: "1px solid", borderColor: "divider" }}>
        <Button type="button" disabled={busy} onClick={onCancel}>Renunță</Button>
        <Button type="submit" variant="contained" disabled={busy || processingLogo}>
          {busy ? "Se salvează…" : race ? "Salvează cursa" : "Creează cursa"}
        </Button>
      </Stack>
    </Stack>
  );
}
