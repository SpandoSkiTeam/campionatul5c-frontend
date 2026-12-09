import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Stack, Typography,
} from "@mui/material";
import { useState } from "react";
import { getRaceRegistrationUrl, type Season, type StaffRace } from "@/components/registration/registrationApi";
import { enqueueErrorSnackbar, enqueueSuccessSnackbar } from "@/components/Snackbar";
import { RaceLogoPreview } from "./RaceLogoField";
import RaceSettingsForm from "./RaceSettingsForm";
import RegulationPreview from "./RegulationPreview";
import StaffActionIcon from "./StaffActionIcon";
import { staffRequest } from "./staffApi";

const raceDate = new Intl.DateTimeFormat("ro-RO", { dateStyle: "long", timeZone: "UTC" });

export default function RaceSettingsPanel({ races, seasons, onSave, onDelete, dirty, onDirty }: {
  races: StaffRace[];
  seasons: Season[];
  onSave: (race: StaffRace) => void;
  onDelete: (id: string) => void;
  dirty: boolean;
  onDirty: (dirty: boolean) => void;
}) {
  const [editor, setEditor] = useState<{ race?: StaffRace } | null>(null);
  const [regulationRace, setRegulationRace] = useState<StaffRace | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StaffRace | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [message, setMessage] = useState("");

  async function deleteRace(race: StaffRace) {
    setDeleting(true);
    setDeleteError("");
    try {
      await staffRequest<void>(`races/${race.id}`, undefined, "DELETE");
      onDelete(race.id);
      setMessage("Cursa a fost ștearsă.");
      setPendingDelete(null);
    } catch (problem) {
      setDeleteError(problem instanceof Error ? problem.message : "Cursa nu a putut fi ștearsă.");
    } finally {
      setDeleting(false);
    }
  }

  async function copyRegistration(race: StaffRace) {
    try {
      await navigator.clipboard.writeText(getRaceRegistrationUrl(race.id));
      enqueueSuccessSnackbar("Înscrieri", "Linkul de înscriere a fost copiat.");
    } catch { enqueueErrorSnackbar("Înscrieri", "Linkul nu a putut fi copiat."); }
  }

  if (regulationRace) return (
    <Stack spacing={2.5}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => setRegulationRace(null)} sx={{ alignSelf: "flex-start" }}>
        Înapoi la curse
      </Button>
      <RegulationPreview race={regulationRace} />
    </Stack>
  );

  function leaveEditor() {
    if (dirty && !window.confirm("Renunți la modificările nesalvate?")) return;
    onDirty(false);
    setEditor(null);
    window.scrollTo(0, 0);
  }

  if (editor) return (
    <Stack spacing={2.5}>
      <Button startIcon={<ArrowBackIcon />} onClick={leaveEditor} sx={{ alignSelf: "flex-start" }}>
        Înapoi la curse
      </Button>
      <Typography variant="h6" component="h2">{editor.race ? `Editează ${editor.race.name}` : "Cursă nouă"}</Typography>
      <RaceSettingsForm race={editor.race} seasons={seasons} onCancel={leaveEditor} onDirty={onDirty}
        onSave={race => {
          onSave(race);
          setEditor(null);
          setMessage("Cursa a fost salvată.");
          window.scrollTo(0, 0);
        }} />
    </Stack>
  );

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography variant="h6" component="h2">Curse existente</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setMessage(""); setEditor({}); }}>
          Adaugă o cursă
        </Button>
      </Stack>
      {message && <Alert severity="success">{message}</Alert>}
      {races.length === 0 && <Alert severity="info">Nu ai adăugat nicio cursă.</Alert>}
      {races.length > 0 && (
        <Stack component="ul" spacing={1} sx={{ listStyle: "none", p: 0, m: 0 }}>
          {races.map(race => (
            <Box key={race.id} component="li" sx={{
              p: { xs: 1.5, sm: 2 }, border: "1px solid", borderColor: "divider", borderRadius: 2,
              display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5,
            }}>
              <Stack direction="row" sx={{ minWidth: 0, gap: 1.5, alignItems: "center" }}>
                <RaceLogoPreview value={race.logoUrl} />
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 0.75 }}>
                    <Typography component="h3" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{race.name}</Typography>
                    {!race.opensAt && <Chip label="Schiță" size="small" variant="outlined" color="primary" />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {raceDate.format(new Date(race.raceDate))} · Sezon {race.seasonYear}
                  </Typography>
                </Box>
              </Stack>
              <Stack direction="row" role="group" aria-label={`Acțiuni pentru ${race.name}`}
                sx={{ ml: { sm: "auto" }, flexWrap: "wrap", gap: 0.5 }}>
                <StaffActionIcon label="Editează cursa" subject={race.name} icon={<EditOutlinedIcon fontSize="small" />}
                  onClick={() => { setMessage(""); setEditor({ race }); window.scrollTo(0, 0); }} />
                <StaffActionIcon label="Regulament" subject={race.name} icon={<DescriptionOutlinedIcon fontSize="small" />}
                  onClick={() => { setRegulationRace(race); window.scrollTo(0, 0); }} />
                <StaffActionIcon label="Copiază linkul de înscriere" subject={race.name} icon={<ContentCopyOutlinedIcon fontSize="small" />}
                  onClick={() => void copyRegistration(race)} />
                <StaffActionIcon label="Șterge cursa" subject={race.name} color="error" icon={<DeleteOutlineIcon fontSize="small" />}
                  onClick={() => { setDeleteError(""); setPendingDelete(race); }} />
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
      <Dialog open={Boolean(pendingDelete)} onClose={() => { if (!deleting) setPendingDelete(null); }}
        aria-labelledby="delete-race-title" aria-describedby="delete-race-description">
        <DialogTitle id="delete-race-title">Ștergi această cursă?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-race-description">
            Cursa „{pendingDelete?.name}” va dispărea din lista de curse.
          </DialogContentText>
          {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button autoFocus disabled={deleting} onClick={() => setPendingDelete(null)}>Renunță</Button>
          <Button color="error" variant="contained" disabled={deleting || !pendingDelete}
            onClick={() => { if (pendingDelete) void deleteRace(pendingDelete); }}>Șterge cursa</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
