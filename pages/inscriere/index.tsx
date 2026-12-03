import { Alert, Box, Button, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";
import RegistrationForm from "@/components/registration/RegistrationForm";
import { getPublicRace, getPublicRegulationUrl, listPublicRaces, register, type PublicRace } from "@/components/registration/registrationApi";

const raceDate = new Intl.DateTimeFormat("ro-RO", { dateStyle: "long", timeZone: "Europe/Bucharest" });
const windowDate = new Intl.DateTimeFormat("ro-RO", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Bucharest",
});

export default function RegistrationPage() {
  const [races, setRaces] = useState<PublicRace[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [dedicated, setDedicated] = useState(false);

  useEffect(() => {
    const raceId = new URLSearchParams(window.location.search).get("cursa");
    const request = raceId ? getPublicRace(raceId).then(race => [race]) : listPublicRaces();
    request.then(items => {
      setDedicated(Boolean(raceId));
      setRaces(items);
    }).catch(() => {
      if (raceId) setUnavailable(true);
      else setError(true);
    }).finally(() => setLoading(false));
  }, []);

  const selected = races.find(race => race.id === selectedId)
    ?? races.find(race => race.acceptingRegistrations)
    ?? races[0];

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.default", p: { xs: 2, sm: 4 } }}>
      <Head><title>Înscriere · Campionatul 5C</title></Head>
      <Paper sx={{ maxWidth: 680, mx: "auto", px: { xs: 2, sm: 4 }, py: 4 }}>
        <Stack spacing={3}>
          <Typography component="h1" variant="h4">{dedicated && selected ? `Înscriere · ${selected.name}` : "Înscriere la Campionatul 5C"}</Typography>
          <Link href="/">Rezultate curse</Link>
          {loading && <LinearProgress aria-label="Se încarcă cursele" />}
          {error && <Alert severity="error">Cursele nu pot fi încărcate momentan.</Alert>}
          {unavailable && <Alert severity="info">Acest formular de înscriere nu este disponibil. <Link href="/inscriere/">Vezi cursele disponibile</Link></Alert>}
          {!loading && !error && !unavailable && !selected && <Alert severity="info">Nu sunt curse cu înscrieri programate.</Alert>}
          {selected && (
            <>
              {!dedicated && <TextField select label="Cursa" value={selected.id} onChange={event => setSelectedId(event.target.value)}>
                {races.map(race => (
                  <MenuItem key={race.id} value={race.id}>{race.name} · {raceDate.format(new Date(race.raceDate))}</MenuItem>
                ))}
              </TextField>}
              <Typography>
                Înscrieri între {windowDate.format(new Date(selected.opensAt))} și {windowDate.format(new Date(selected.closesAt))}, ora României.
              </Typography>
              {selected.hasPublicRegulation && <Button component="a" href={getPublicRegulationUrl(selected.id, selected.regulationVersion)} variant="outlined" sx={{ alignSelf: "flex-start" }}>
                Descarcă regulamentul PDF
              </Button>}
              {selected.acceptingRegistrations ? (
                <>
                  <Typography>Înscrierea este confirmată automat dacă datele sunt valide și concurentul se încadrează într-o categorie. Acordul parental se semnează la check-in.</Typography>
                  <RegistrationForm key={`${selected.id}-${selected.regulationVersion ?? ""}`}
                    regulationVersion={selected.regulationVersion} submit={entry => register(selected.id, entry)} />
                </>
              ) : <Alert severity="info">Înscrierile nu sunt deschise pentru această cursă.</Alert>}
            </>
          )}
        </Stack>
      </Paper>
    </Box>
  );
}
