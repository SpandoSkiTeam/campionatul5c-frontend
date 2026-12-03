import { Alert, Button, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { raceDayRequest, type SigningSheet, type SigningSheetSummary } from "./raceDayApi";

type Orientation = "portrait" | "landscape";

async function download(model: SigningSheet, orientation: Orientation) {
  const { downloadSigningSheet } = await import("./signingSheetPdf");
  await downloadSigningSheet(model, orientation);
}

export default function SigningSheets({ raceId, sheets, refresh }: {
  raceId: string;
  sheets: SigningSheetSummary[];
  refresh: () => Promise<void>;
}) {
  const [downloadedVersion, setDownloadedVersion] = useState("");
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const main = sheets.find(sheet => sheet.number === 1);
  const issued = Boolean(main?.issuedAt);

  async function act(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Lista nu a putut fi pregătită.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadVersion(model: SigningSheet) {
    await download(model, orientation);
    setDownloadedVersion(model.sheet.version);
  }

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}
      <Typography>Listele sunt anexe la acordul pentru participare. Păstrează paginile semnate la dosarul cursei.</Typography>
      <TextField select label="Orientare pagină A4" size="small" value={orientation} disabled={busy}
        onChange={event => setOrientation(event.target.value === "landscape" ? "landscape" : "portrait")}
        sx={{ alignSelf: "flex-start", minWidth: 210 }}>
        <MenuItem value="portrait">Portret</MenuItem>
        <MenuItem value="landscape">Peisaj</MenuItem>
      </TextField>
      {!issued ? (
        <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
          <Button variant="outlined" disabled={busy} onClick={() => act(async () => {
            const model = await raceDayRequest<SigningSheet>(raceId, "sheets/main", {});
            await refresh();
            await downloadVersion(model);
          })}>Generează și descarcă lista principală</Button>
          <Button variant="contained" disabled={busy || !main || downloadedVersion !== main.version}
            onClick={() => act(async () => {
              await raceDayRequest<SigningSheet>(raceId, "sheets/start", { version: main?.version });
              await refresh();
              setMessage("Lista principală a fost emisă. Poți începe semnarea.");
            })}>Începe semnarea</Button>
        </Stack>
      ) : (
        <Button variant="contained" disabled={busy} onClick={() => act(async () => {
          const model = await raceDayRequest<SigningSheet>(raceId, "sheets/supplement", {});
          await refresh();
          await downloadVersion(model);
        })}>Emite și descarcă o listă suplimentară</Button>
      )}
      {sheets.map(sheet => (
        <Button key={sheet.id} disabled={busy} onClick={() => act(async () => {
          const model = await raceDayRequest<SigningSheet>(raceId, `sheets/${sheet.id}`);
          await downloadVersion(model);
        })}>
          {sheet.number === 1 ? "Descarcă lista principală" : `Descarcă lista suplimentară nr. ${sheet.number - 1}`}
        </Button>
      ))}
    </Stack>
  );
}
