import ExpandMore from "@mui/icons-material/ExpandMore";
import { Accordion, AccordionDetails, AccordionSummary, Box, Checkbox, FormControlLabel, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { type OfficialRaceConfiguration, type RaceSchedule } from "@/components/registration/registrationApi";

const grid = { display: "grid", gap: 2, gridTemplateColumns: { sm: "repeat(2, minmax(0, 1fr))" } };

export function officialRaceInput(data: FormData): OfficialRaceConfiguration {
  const text = (name: string) => String(data.get(name) ?? "").trim() || null;
  const time = (name: string) => { const value = text(name); return value ? `${value}:00` : null; };
  const number = (name: string) => { const value = text(name); return value === null ? null : Number(value); };
  const entryMode = text("entryMode");
  return {
    location: text("location"),
    technicalMeeting: time("technicalMeeting"),
    inspectionStart: time("inspectionStart"),
    inspectionEnd: time("inspectionEnd"),
    secondRunStart: time("secondRunStart"),
    awardsTime: time("awardsTime"),
    awardsConfirmed: data.has("awardsConfirmed"),
    raffleConfirmed: data.has("raffleConfirmed"),
    entryMode,
    feeRon: entryMode === "paid" ? number("feeRon") : null,
    refundPolicy: entryMode === "paid" ? text("refundPolicy") : null,
    discipline: text("discipline"),
    runCount: number("runCount"),
    rankingMethod: text("rankingMethod"),
    firstAidConfirmed: data.has("firstAidConfirmed"),
    firstAidProvider: text("firstAidProvider"),
    timingProvider: text("timingProvider"),
    contact: text("contact"),
    photoAlbumUrl: text("photoAlbumUrl"),
  };
}

function TimeField({ name, label, value, disabled }: { name: string; label: string; value?: string | null; disabled?: boolean }) {
  return <TextField name={name} type="time" label={label} fullWidth disabled={disabled}
    defaultValue={value?.slice(0, 5) ?? ""} slotProps={{ inputLabel: { shrink: true } }} />;
}

export default function OfficialRaceFields({ official, schedule }: {
  official?: OfficialRaceConfiguration | null;
  schedule?: RaceSchedule | null;
}) {
  const [entryMode, setEntryMode] = useState(official?.entryMode ?? "");
  const [runCount, setRunCount] = useState(String(official?.runCount ?? ""));
  const nativeSelect = { select: { native: true as const }, inputLabel: { shrink: true } };

  return (
    <Accordion variant="outlined" disableGutters sx={{ "&::before": { display: "none" } }}>
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Typography component="h3" variant="h6">Date oficiale ale cupei</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={3.5}>
          <Stack component="section" spacing={1.5}>
            <Typography component="h4" variant="subtitle1">Formatul concursului</Typography>
            <Box sx={grid}>
              <TextField name="location" label="Locația cupei" defaultValue={official?.location ?? ""}
                slotProps={{ htmlInput: { maxLength: 180 } }} />
              <TextField name="discipline" label="Proba" select defaultValue={official?.discipline ?? "giant-slalom"} slotProps={nativeSelect}>
                <option value="giant-slalom">Slalom uriaș</option>
              </TextField>
              <TextField name="runCount" label="Număr de manșe" type="number" value={runCount}
                onChange={event => setRunCount(event.target.value)} slotProps={{ htmlInput: { min: 1, step: 1 } }} />
              <TextField name="rankingMethod" label="Metoda de clasament" select slotProps={nativeSelect}
                defaultValue={official?.rankingMethod === "single" ? "best" : official?.rankingMethod ?? ""}>
                <option value="">Neconfirmată</option>
                <option value="best">Cea mai bună manșă</option>
                <option value="sum">Suma manșelor</option>
              </TextField>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Concurenții cu DNS, DNF sau DSQ pot coborî în manșele următoare și primesc timpul în afara clasamentului.
            </Typography>
          </Stack>
          <Stack component="section" spacing={1.5}>
            <Typography component="h4" variant="subtitle1">Programul cursei · ora României</Typography>
            <Box sx={grid}>
              <TimeField name="validationStart" label="Validare de la" value={schedule?.validationStart} />
              <TimeField name="validationEnd" label="Validare până la" value={schedule?.validationEnd} />
              <TimeField name="inspectionStart" label="Recunoaștere de la" value={official?.inspectionStart} />
              <TimeField name="inspectionEnd" label="Recunoaștere până la" value={official?.inspectionEnd} />
              <TimeField name="startTime" label="Ora de start" value={schedule?.startTime} />
              <Box hidden={Number(runCount) === 1}>
                <TimeField name="secondRunStart" label="Start manșa a doua" value={official?.secondRunStart} disabled={Number(runCount) === 1} />
              </Box>
              <TimeField name="technicalMeeting" label="Ședință tehnică" value={official?.technicalMeeting} />
              <TimeField name="awardsTime" label="Festivitatea de premiere" value={official?.awardsTime} />
            </Box>
            <Box>
              <FormControlLabel control={<Checkbox name="awardsConfirmed" defaultChecked={official?.awardsConfirmed} />} label="Premiere confirmată" />
              <FormControlLabel control={<Checkbox name="raffleConfirmed" defaultChecked={official?.raffleConfirmed} />} label="Tombolă confirmată" />
            </Box>
          </Stack>
          <Stack component="section" spacing={1.5}>
            <Typography component="h4" variant="subtitle1">Participare</Typography>
            <Box sx={grid}>
              <TextField name="entryMode" label="Regim de participare" select value={entryMode}
                slotProps={nativeSelect} onChange={event => setEntryMode(event.target.value)}>
                <option value="">Neconfirmat</option>
                <option value="free">Gratuit</option>
                <option value="paid">Cu taxă</option>
              </TextField>
              {entryMode === "paid" && <TextField name="feeRon" label="Taxă de participare (RON)" type="number"
                defaultValue={official?.feeRon ?? ""} slotProps={{ htmlInput: { min: 0.01, step: 0.01 } }} />}
            </Box>
            {entryMode === "paid" && <TextField name="refundPolicy" label="Politică aprobată de rambursare" multiline minRows={2}
              defaultValue={official?.refundPolicy ?? ""} slotProps={{ htmlInput: { maxLength: 1500 } }} />}
          </Stack>
          <Stack component="section" spacing={1.5}>
            <Typography component="h4" variant="subtitle1">Organizare și siguranță</Typography>
            <Box sx={grid}>
              <TextField name="firstAidProvider" label="Furnizor prim ajutor" defaultValue={official?.firstAidProvider ?? "Salvamont"}
                slotProps={{ htmlInput: { maxLength: 180 } }} />
              <TextField name="timingProvider" label="Furnizor cronometraj" defaultValue={official?.timingProvider ?? ""}
                slotProps={{ htmlInput: { maxLength: 180 } }} />
              <TextField name="contact" label="Contact public organizator" defaultValue={official?.contact ?? "office@spandoskiteam.ro"}
                slotProps={{ htmlInput: { maxLength: 250 } }} />
            </Box>
            <FormControlLabel control={<Checkbox name="firstAidConfirmed" defaultChecked={official?.firstAidConfirmed} />}
              label="Măsurile de prim ajutor și intervenție sunt confirmate" />
          </Stack>
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
