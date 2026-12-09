import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import UndoRoundedIcon from "@mui/icons-material/UndoRounded";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import PinOutlinedIcon from "@mui/icons-material/PinOutlined";
import {
  Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  LinearProgress, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import RegistrationForm from "@/components/registration/RegistrationForm";
import { type Receipt, type Registration, type RegistrationRow, type StaffRace } from "@/components/registration/registrationApi";
import BibControls from "./BibControls";
import StartList from "./StartList";
import StaffActionIcon from "./StaffActionIcon";
import SigningSheets from "./SigningSheets";
import { raceDayRequest, type RaceDayView } from "./raceDayApi";
import { staffRequest } from "./staffApi";

type Action = "bib" | "check-in" | "undo" | "status" | "remove";
type RaceTool = "bibs" | "sheets" | "walk-in" | "start-list";
const checkInTime = new Intl.DateTimeFormat("ro-RO", { timeStyle: "short", timeZone: "Europe/Bucharest" });
const actionLabels: Record<Action, string> = {
  bib: "Număr de concurs",
  "check-in": "Validează check-in-ul",
  undo: "Anulează check-in-ul",
  status: "Statut în rezultate",
  remove: "Șterge înscrierea",
};

function RacerActionDialog({ row, action, raceId, refresh, onClose, onRemoved }: {
  row: RegistrationRow;
  action: Action;
  raceId: string;
  refresh: () => Promise<void>;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const removal = action === "remove";
  const removalBlocked = removal && Boolean(row.checkedInAt);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || removalBlocked) return;
    const data = new FormData(event.currentTarget);
    const reason = String(data.get("reason") ?? "").trim();
    if (removal && !reason) {
      setError("Completează motivul ștergerii înscrierii.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (action === "bib") {
        await raceDayRequest(raceId, `bibs/${row.racerId}`, {
          number: Number(data.get("bib")), reason: reason || null,
        });
      } else if (action === "check-in") {
        await raceDayRequest(raceId, `check-in/${row.racerId}`, {
          agreementSigned: data.has("agreementSigned"), bibHandedOut: data.has("bibHandedOut"),
        });
      } else if (action === "status") {
        await raceDayRequest(raceId, `results/${row.racerId}/status`, {
          runNumber: Number(data.get("runNumber")), status: String(data.get("status")),
        });
      } else if (removal) {
        await raceDayRequest(raceId, `registrations/${row.racerId}/remove`, { confirmedAt: row.confirmedAt, reason });
        onRemoved();
      } else {
        await raceDayRequest(raceId, `check-in/${row.racerId}/undo`, { reason });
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
    <Dialog open fullWidth maxWidth="xs" onClose={() => { if (!busy) onClose(); }} aria-labelledby="racer-action-title" aria-describedby={removal ? "remove-registration-description" : undefined}>
      <Box component="form" onSubmit={submit}>
        <DialogTitle id="racer-action-title">{actionLabels[action]}</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ pt: 0.5 }}>
            <Typography>{row.lastName} {row.firstName} · {row.ageGroup}</Typography>
            {error && <Alert severity="error">{error}</Alert>}
            {removal && <Typography id="remove-registration-description" color="text.secondary">
              {removalBlocked
                ? "Pentru a șterge înscrierea, anulează mai întâi check-in-ul. Înscrierile cu manșe cronometrate sunt protejate."
                : "Participantul va dispărea din lista acestei curse. Înscrierea la alte curse și documentele deja emise se păstrează."}
            </Typography>}
            {action === "bib" && (
              <TextField name="bib" label="Număr de concurs" defaultValue={row.bibNumber ?? ""} type="number" required
                slotProps={{ htmlInput: { min: 1, max: 2_147_483_647, step: 1 } }} />
            )}
            {((action === "bib" && row.checkedInAt) || action === "undo" || (removal && !removalBlocked)) && (
              <TextField name="reason" label={removal ? "Motivul ștergerii" : "Motiv"} required
                disabled={busy} slotProps={{ htmlInput: { maxLength: 300 } }} />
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
          <Button type="button" onClick={onClose} disabled={busy} autoFocus={removal}>{removalBlocked ? "Închide" : "Renunță"}</Button>
          {!removalBlocked && <Button type="submit" variant="contained" color={removal ? "error" : "primary"} disabled={busy}>
            {removal ? busy ? "Se șterge…" : "Șterge înscrierea" : action === "check-in" ? "Validează" : "Salvează modificarea"}
          </Button>}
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
  const [notice, setNotice] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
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
  const selectAction = (row: RegistrationRow, action: Action) => {
    setNotice("");
    setRacerAction({ row, action });
  };

  function removed(row: RegistrationRow) {
    setView(current => current ? { ...current, entries: current.entries.filter(entry => entry.racerId !== row.racerId) } : current);
    setNotice(`Înscrierea pentru ${name(row)} a fost ștearsă.`);
    requestAnimationFrame(() => searchInput.current?.focus());
  }

  const empty = term ? "Niciun participant nu corespunde căutării." : "Nicio înscriere găsită.";
  const status = (row: RegistrationRow) => <Chip size="small" variant={row.checkedInAt ? "filled" : "outlined"}
    color={row.checkedInAt ? "success" : "default"}
    label={row.checkedInAt ? `Validat · ${checkInTime.format(new Date(row.checkedInAt))}` : "În așteptare"} />;
  const name = (row: RegistrationRow) => `${row.lastName} ${row.firstName}`;
  const actions = (row: RegistrationRow) => <Stack direction="row" role="group" aria-label={`Acțiuni pentru ${name(row)}`}
    sx={{ justifyContent: { lg: "flex-end" }, flexWrap: "wrap", gap: 0.5 }}>
    <StaffActionIcon label={row.bibNumber === null ? "Atribuie număr" : "Schimbă numărul"} subject={name(row)}
      icon={<PinOutlinedIcon fontSize="small" />} onClick={() => selectAction(row, "bib")} />
    {row.checkedInAt ? <>
      <StaffActionIcon label="Statut rezultat" subject={name(row)} icon={<FactCheckOutlinedIcon fontSize="small" />}
        onClick={() => selectAction(row, "status")} />
      <StaffActionIcon label="Anulează check-in" subject={name(row)} icon={<UndoRoundedIcon fontSize="small" />}
        onClick={() => selectAction(row, "undo")} />
    </> : <StaffActionIcon label="Validează check-in" subject={name(row)} color="success"
      icon={<HowToRegOutlinedIcon fontSize="small" />} onClick={() => selectAction(row, "check-in")}
      disabled={!view.isRaceDay || row.bibNumber === null}
      hint={!view.isRaceDay ? "Validarea este disponibilă în ziua cursei." :
        row.bibNumber === null ? "Atribuie mai întâi un număr de concurs." : undefined} />}
    <StaffActionIcon label="Șterge înscrierea" subject={name(row)} color="error"
      icon={<DeleteOutlinedIcon fontSize="small" />} onClick={() => selectAction(row, "remove")} />
  </Stack>;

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
      {notice && <Alert severity="success">{notice}</Alert>}
      <TextField inputRef={searchInput} size="small" label="Caută participanți" placeholder="Număr, nume sau categorie" value={search}
        onChange={event => setSearch(event.target.value)} sx={{ maxWidth: 450 }} />
      {!view.isRaceDay && <Typography variant="body2" color="text.secondary">Validarea check-in-ului este disponibilă în ziua cursei.</Typography>}
      <Stack component="ul" spacing={1} aria-label="Participanți înscriși"
        sx={{ display: { xs: "flex", lg: "none" }, listStyle: "none", p: 0, m: 0 }}>
        {visible.length === 0 && <li><Alert severity="info">{empty}</Alert></li>}
        {visible.map(row => <Stack component="li" key={row.racerId} spacing={1.25}
          sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, minWidth: 0, p: 1.5 }}>
          <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
            <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 700 }}>{name(row)}</Typography>
              <Typography variant="body2" color="text.secondary">
                {row.ageGroup} · {row.bibNumber === null ? "Fără număr" : `Nr. ${row.bibNumber}`}
              </Typography>
            </Box>
            {status(row)}
          </Stack>
          {actions(row)}
          <Box component="details" sx={{ overflowWrap: "anywhere", color: "text.secondary",
            "& summary": { cursor: "pointer", minHeight: 40, display: "list-item", alignContent: "center" } }}>
            <summary>Date de contact · {row.walkIn ? "La fața locului" : "Online"}</summary>
            {row.guardianName && <Typography variant="body2">{row.guardianName}</Typography>}
            <Typography variant="body2">{row.contactEmail}</Typography>
            <Typography variant="body2">{row.contactPhone}</Typography>
          </Box>
        </Stack>)}
      </Stack>
      <TableContainer tabIndex={0} role="region" aria-label="Tabel participanți" sx={{ display: { xs: "none", lg: "block" }, border: "1px solid", borderColor: "divider", borderRadius: 2 }}>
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
                  {empty}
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
                  {status(row)}
                </TableCell>
                <TableCell align="right">
                  {actions(row)}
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
        <RacerActionDialog {...racerAction} raceId={race.id} refresh={refreshRoster}
          onRemoved={() => removed(racerAction.row)} onClose={() => setRacerAction(null)} />
      )}
    </Stack>
  );
}
