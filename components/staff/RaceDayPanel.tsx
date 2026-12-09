import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import PinOutlinedIcon from "@mui/icons-material/PinOutlined";
import {
  Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  LinearProgress, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from "react";
import RegistrationForm from "@/components/registration/RegistrationForm";
import { type Receipt, type Registration, type RegistrationRow, type StaffRace } from "@/components/registration/registrationApi";
import BibControls from "./BibControls";
import StartList from "./StartList";
import SigningSheets from "./SigningSheets";
import { raceDayRequest, type RaceDayView } from "./raceDayApi";
import { staffRequest } from "./staffApi";

type Action = "bib" | "check-in" | "undo" | "status";
type RaceTool = "bibs" | "sheets" | "walk-in" | "start-list";
const checkInTime = new Intl.DateTimeFormat("ro-RO", { timeStyle: "short", timeZone: "Europe/Bucharest" });
const actionLabels: Record<Action, string> = {
  bib: "Număr de concurs",
  "check-in": "Validează check-in-ul",
  undo: "Anulează check-in-ul",
  status: "Statut în rezultate",
};

function RacerActionDialog({ row, action, raceId, refresh, onClose }: {
  row: RegistrationRow;
  action: Action;
  raceId: string;
  refresh: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (action === "bib") {
        await raceDayRequest(raceId, `bibs/${row.racerId}`, {
          number: Number(data.get("bib")), reason: String(data.get("reason") ?? "").trim() || null,
        });
      } else if (action === "check-in") {
        await raceDayRequest(raceId, `check-in/${row.racerId}`, {
          agreementSigned: data.has("agreementSigned"), bibHandedOut: data.has("bibHandedOut"),
        });
      } else if (action === "status") {
        await raceDayRequest(raceId, `results/${row.racerId}/status`, {
          runNumber: Number(data.get("runNumber")), status: String(data.get("status")),
        });
      } else {
        await raceDayRequest(raceId, `check-in/${row.racerId}/undo`, { reason: String(data.get("reason")).trim() });
      }
      onClose();
      void refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Modificarea nu a fost salvată.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="xs" onClose={() => { if (!busy) onClose(); }} aria-labelledby="racer-action-title">
      <Box component="form" onSubmit={submit}>
        <DialogTitle id="racer-action-title">{actionLabels[action]}</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ pt: 0.5 }}>
            <Typography>{row.lastName} {row.firstName} · {row.ageGroup}</Typography>
            {error && <Alert severity="error">{error}</Alert>}
            {action === "bib" && (
              <TextField name="bib" label="Număr de concurs" defaultValue={row.bibNumber ?? ""} type="number" required
                slotProps={{ htmlInput: { min: 1, max: 2_147_483_647, step: 1 } }} />
            )}
            {((action === "bib" && row.checkedInAt) || action === "undo") && (
              <TextField name="reason" label="Motiv" required slotProps={{ htmlInput: { maxLength: 300 } }} />
            )}
            {action === "status" && <>
              <TextField name="runNumber" select label="Manșa" defaultValue="1">
                <MenuItem value="1">Manșa 1</MenuItem><MenuItem value="2">Manșa 2</MenuItem>
              </TextField>
              <TextField name="status" select label="Statut" defaultValue="" required>
                <MenuItem value="DNS">DNS · Nu a luat startul</MenuItem>
                <MenuItem value="DNF">DNF · Nu a terminat</MenuItem>
                <MenuItem value="DSQ">DSQ · Descalificat</MenuItem>
              </TextField>
            </>}
            {action === "check-in" && (
              <Stack>
                <FormControlLabel control={<Checkbox name="agreementSigned" required />} label="Acordul pe hârtie a fost semnat" />
                <FormControlLabel control={<Checkbox name="bibHandedOut" required />} label={`Numărul de concurs ${row.bibNumber} a fost predat`} />
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={onClose} disabled={busy}>Renunță</Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {action === "check-in" ? "Validează" : "Salvează modificarea"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function RaceToolDialog({ title, open, onClose, keepMounted, children }: {
  title: string;
  open: boolean;
  onClose: () => void;
  keepMounted?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onClose={onClose} keepMounted={keepMounted} fullWidth maxWidth="sm" aria-label={title}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Box sx={{ pt: 1 }}>{children}</Box></DialogContent>
      <DialogActions><Button onClick={onClose}>Închide</Button></DialogActions>
    </Dialog>
  );
}

export default function RaceDayPanel({ race, canEditShared }: { race: StaffRace; canEditShared: boolean }) {
  const [view, setView] = useState<RaceDayView | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tool, setTool] = useState<RaceTool | null>(null);
  const [racerAction, setRacerAction] = useState<{ row: RegistrationRow; action: Action } | null>(null);
  const load = useCallback(() => raceDayRequest<RaceDayView>(race.id), [race.id]);
  const refresh = async () => setView(await load());
  const closeTool = () => setTool(null);
  const refreshRoster = () => refresh().catch(() => setError("Modificarea a fost salvată. Reîncarcă pagina pentru lista actualizată."));

  useEffect(() => {
    let active = true;
    load().then(result => { if (active) setView(result); })
      .catch(() => { if (active) setError("Datele de check-in nu pot fi încărcate."); });
    return () => { active = false; };
  }, [load]);

  async function add(entry: Registration) {
    const receipt = await staffRequest<Receipt>(`races/${race.id}/registrations`, entry);
    void refreshRoster();
    return receipt;
  }

  if (!view) return error ? <Alert severity="error">{error}</Alert> : <LinearProgress aria-label="Se încarcă înscrierile" />;

  const term = search.trim().toLocaleLowerCase("ro");
  const visible = view.entries.filter(row =>
    [row.bibNumber, `${row.lastName} ${row.firstName}`, `${row.firstName} ${row.lastName}`, row.ageGroup]
      .some(value => String(value ?? "").toLocaleLowerCase("ro").includes(term)));
  const checkedIn = view.entries.filter(row => row.checkedInAt).length;
  const selectAction = (row: RegistrationRow, action: Action) => setRacerAction({ row, action });

  return (
    <Stack spacing={2.25} component="section" aria-label="Înscrieri confirmate și check-in">
      <Stack direction={{ xs: "column", lg: "row" }} sx={{ justifyContent: "space-between", gap: 1.5 }}>
        <Box>
          <Typography variant="h6" component="h2">Înscrieri confirmate · {race.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {view.entries.length} înscriși · {checkedIn} validați
          </Typography>
        </Box>
        <Stack direction="row" sx={{ alignItems: "flex-start", flexWrap: "wrap", gap: 1 }}>
          <Button variant="outlined" startIcon={<PinOutlinedIcon />} onClick={() => setTool("bibs")}>Numere lipsă</Button>
          <Button variant="outlined" onClick={() => setTool("start-list")}>Lista de start</Button>
          <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={() => setTool("sheets")}>Export semnături</Button>
          <Button variant="contained" startIcon={<PersonAddOutlinedIcon />} onClick={() => setTool("walk-in")}>
            Înscriere la fața locului
          </Button>
        </Stack>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField size="small" label="Caută după număr, nume sau categorie" value={search}
        onChange={event => setSearch(event.target.value)} sx={{ maxWidth: 450 }} />
      {!view.isRaceDay && <Typography variant="body2" color="text.secondary">Validarea check-in-ului este disponibilă în ziua cursei.</Typography>}
      <TableContainer tabIndex={0} role="region" aria-label="Tabel participanți" sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}>
        <Table size="small" aria-label="Participanți înscriși" sx={{ minWidth: 750 }}>
          <TableHead sx={{ bgcolor: "#edf5fc", "& .MuiTableCell-root": { fontWeight: 700, whiteSpace: "nowrap" } }}>
            <TableRow>
              <TableCell scope="col">Nr.</TableCell>
              <TableCell scope="col">Participant</TableCell>
              <TableCell scope="col">Categorie</TableCell>
              <TableCell scope="col">Contact</TableCell>
              <TableCell scope="col">Check-in</TableCell>
              <TableCell scope="col" align="right">Acțiuni</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 3, color: "text.secondary" }}>
                  {term ? "Niciun participant nu corespunde căutării." : "Nicio înscriere găsită."}
                </TableCell>
              </TableRow>
            )}
            {visible.map(row => (
              <TableRow key={row.racerId} hover>
                <TableCell sx={{ fontVariantNumeric: "tabular-nums" }}>{row.bibNumber ?? "—"}</TableCell>
                <TableCell component="th" scope="row">
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{row.lastName} {row.firstName}</Typography>
                  <Typography variant="caption" color="text.secondary">{row.walkIn ? "La fața locului" : "Online"}</Typography>
                </TableCell>
                <TableCell>{row.ageGroup}</TableCell>
                <TableCell sx={{ overflowWrap: "anywhere", minWidth: 150 }}>
                  {[row.guardianName, row.contactEmail, row.contactPhone].filter(Boolean).map((value, index) => (
                    <Typography key={index} variant="body2">{value}</Typography>
                  ))}
                </TableCell>
                <TableCell>
                  <Chip size="small" variant={row.checkedInAt ? "filled" : "outlined"} color={row.checkedInAt ? "success" : "default"}
                    label={row.checkedInAt ? `Validat · ${checkInTime.format(new Date(row.checkedInAt))}` : "În așteptare"} />
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end", whiteSpace: "nowrap" }}>
                    <Button size="small" onClick={() => selectAction(row, "bib")}>{row.bibNumber === null ? "Atribuie număr" : "Schimbă numărul"}</Button>
                    {row.checkedInAt ? (
                      <>
                        <Button size="small" onClick={() => selectAction(row, "status")}>Statut rezultat</Button>
                        <Button size="small" onClick={() => selectAction(row, "undo")}>Anulează</Button>
                      </>
                    ) : (
                      <Button size="small" variant="outlined" disabled={!view.isRaceDay || row.bibNumber === null}
                        onClick={() => selectAction(row, "check-in")}>Validează</Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <RaceToolDialog title="Lista de start" open={tool === "start-list"} onClose={closeTool}>
        <StartList raceId={race.id} view={view} refresh={refresh} />
      </RaceToolDialog>
      <RaceToolDialog title="Numere lipsă" open={tool === "bibs"} onClose={closeTool}>
        <BibControls raceId={race.id} view={view} refresh={refresh} canEditShared={canEditShared} />
      </RaceToolDialog>
      <RaceToolDialog title="Export liste pentru semnături" open={tool === "sheets"} onClose={closeTool} keepMounted>
        <SigningSheets raceId={race.id} sheets={view.sheets} refresh={refresh} />
      </RaceToolDialog>
      <RaceToolDialog title="Înscriere la fața locului" open={tool === "walk-in"} onClose={closeTool}>
        <RegistrationForm raceDate={race.raceDate} submit={add} />
      </RaceToolDialog>
      {racerAction && (
        <RacerActionDialog {...racerAction} raceId={race.id} refresh={refreshRoster} onClose={() => setRacerAction(null)} />
      )}
    </Stack>
  );
}
