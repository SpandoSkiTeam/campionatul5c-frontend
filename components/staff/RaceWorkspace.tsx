import { Alert, Box, Divider, LinearProgress, MenuItem, Stack, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import { type Season, type StaffRace } from "@/components/registration/registrationApi";
import { SeasonSettingsForm } from "./RaceSettingsForm";
import RaceSettingsPanel from "./RaceSettingsPanel";
import RaceDayPanel from "./RaceDayPanel";
import { staffRequest, type StaffRole } from "./staffApi";

export default function RaceWorkspace({ role, section, dirty, onDirty }: {
  role: StaffRole;
  dirty: boolean;
  onDirty: (dirty: boolean) => void;
  section: "seasons" | "races" | "race-day";
}) {
  const [races, setRaces] = useState<StaffRace[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selected, setSelected] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const isSuperAdmin = role === "SuperAdmin";

  useEffect(() => {
    const load = isSuperAdmin
      ? Promise.all([staffRequest<StaffRace[]>("races"), staffRequest<Season[]>("races/seasons")])
        .then(([nextRaces, nextSeasons]) => {
          setRaces(nextRaces.sort((a, b) => a.raceDate.localeCompare(b.raceDate)));
          setSeasons(nextSeasons);
        })
      : staffRequest<StaffRace | undefined>("races/current").then(race => setRaces(race ? [race] : []));
    load.catch(() => setError("Cursele nu pot fi încărcate.")).finally(() => setLoaded(true));
  }, [isSuperAdmin]);

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Bucharest" });
  const defaultRace = races.find(item => item.raceDate >= today) ?? races.at(-1);
  const race = isSuperAdmin ? races.find(item => item.id === (selected ?? defaultRace?.id)) : races[0];

  function saveRace(updated: StaffRace) {
    setRaces(previous => [...previous.filter(item => item.id !== updated.id), updated]
      .sort((a, b) => a.raceDate.localeCompare(b.raceDate)));
    setSelected(updated.id);
  }

  function saveSeason(updated: Season) {
    setSeasons(previous => [...previous.filter(item => item.year !== updated.year), updated]
      .sort((a, b) => b.year - a.year));
  }

  if (!loaded) return <LinearProgress aria-label="Se încarcă gestionarea curselor" />;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!isSuperAdmin) return race ? <RaceDayPanel key={race.id} race={race} canEditShared={false} />
    : <Alert severity="info">Nu există nicio cursă pentru astăzi sau programată în viitor.</Alert>;
  if (section === "seasons") return <SeasonSettingsForm seasons={seasons} onSave={saveSeason} onDirty={onDirty} />;

  if (section === "races") return (
    <RaceSettingsPanel races={races} seasons={seasons} onSave={saveRace} dirty={dirty} onDirty={onDirty}
      onDelete={id => {
        setRaces(previous => previous.filter(item => item.id !== id));
        setSelected(previous => previous === id ? undefined : previous);
      }} />
  );

  const activeRace = race ?? defaultRace;
  if (!activeRace) return <Alert severity="info">Creează o cursă pentru a gestiona înscrierile și check-in-ul.</Alert>;

  return (
    <Stack spacing={2.5}>
      <Box sx={{ bgcolor: "#edf5fc", border: "1px solid", borderColor: "divider", p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
        <TextField select fullWidth id="staff-active-race" label="Cursă" value={activeRace.id}
          sx={{ maxWidth: 480, bgcolor: "background.paper", borderRadius: 1 }}
          onChange={event => setSelected(event.target.value)}>
          {races.map(item => <MenuItem value={item.id} key={item.id}>{item.name} · {item.raceDate}</MenuItem>)}
        </TextField>
      </Box>
      <Divider />
      <RaceDayPanel key={activeRace.id} race={activeRace} canEditShared />
    </Stack>
  );
}
