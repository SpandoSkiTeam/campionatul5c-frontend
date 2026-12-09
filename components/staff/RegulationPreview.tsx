import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Divider, LinearProgress, Stack, Table, TableBody, TableCell, TextField,
  TableContainer, TableHead, TableRow, Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { getPublicRegulationUrl, getStaffRegulationUrl, type StaffRace } from "@/components/registration/registrationApi";
import { StaffApiError, staffRequest } from "./staffApi";

type Link = { label: string; url: string };
type Publication = { number: number; publishedAt: string; fileName: string };
type Preview = {
  revision: string;
  blockers: string[];
  publishedVersions: Publication[];
  document: {
    raceName: string; raceDate: string; location: string | null; raceLogo: string | null; organizer: string;
    organizerWebsite: Link | null; contact: string | null; programNote: string;
    program: { time: string; name: string }[];
    categories: { name: string; sex: string; birthYears: string }[];
    articles: { number: number; title: string; paragraphs: { text?: string; link?: Link; categories?: boolean }[] }[];
  };
};

const date = new Intl.DateTimeFormat("ro-RO", { dateStyle: "long", timeZone: "Europe/Bucharest" });

function RegulationTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <TableContainer sx={{ "& .MuiTableCell-root": { overflowWrap: "anywhere", px: { xs: 0.75, sm: 2 } } }}>
      <Table size="small">
        <TableHead sx={{ bgcolor: "#edf5fc" }}><TableRow>{headers.map(value => <TableCell key={value} scope="col">{value}</TableCell>)}</TableRow></TableHead>
        <TableBody>{rows.map((row, index) => (
          <TableRow key={index}>{row.map((value, col) => <TableCell key={col}>{value}</TableCell>)}</TableRow>
        ))}</TableBody>
      </Table>
    </TableContainer>
  );
}

export default function RegulationPreview({ race }: { race: StaffRace }) {
  const request = `races/${race.id}/regulament`;
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [reload, setReload] = useState(0);

  function refresh() {
    setError("");
    setPreview(undefined);
    setReload(attempt => attempt + 1);
  }
  useEffect(() => {
    let active = true;
    staffRequest<Preview>(request).then(value => { if (active) setPreview(value); })
      .catch(() => { if (active) setError("Ciorna nu a putut fi încărcată."); });
    return () => { active = false; };
  }, [request, reload]);
  if (!preview) return error ? <Alert severity="error" action={<Button onClick={refresh}>Reîncearcă</Button>}>{error}</Alert> : <LinearProgress aria-label="Se încarcă regulamentul" />;

  const { document, blockers, publishedVersions } = preview;

  async function publish(revision: string) {
    if (publishing) return;
    setError("");
    setNotice("");
    setPublishing(true);
    try {
      const result = await staffRequest<Publication>(`${request}/publish`, { revision });
      setNotice(`Versiunea ${result.number} a fost publicată.`);
      setPreview(previous => previous ? { ...previous, publishedVersions: [result, ...previous.publishedVersions] } : previous);
      setConfirming(false);
      const refreshed = await staffRequest<Preview>(request).catch(() => undefined);
      if (refreshed) setPreview(refreshed);
    } catch (problem) {
      setConfirming(false);
      if (problem instanceof StaffApiError && problem.status === 409) {
        const current = await staffRequest<Preview>(request).catch(() => undefined);
        if (current) setPreview(current);
      }
      setError(problem instanceof Error ? problem.message : "Publicarea nu a reușit.");
    } finally { setPublishing(false); }
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
        <Chip label="Ciornă" color="info" />
        <Button component="a" href={getStaffRegulationUrl(race.id)} variant="outlined">Descarcă PDF-ul ciornei</Button>
        <Button variant="contained" disabled={blockers.length > 0 || publishing}
          onClick={() => setConfirming(true)}>Publică versiune nouă</Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {notice && <Alert severity="success">{notice}</Alert>}
      {blockers.length > 0 && (
        <Alert severity="warning">
          <Typography sx={{ fontWeight: 700 }}>Verificări necesare înainte de publicare</Typography>
          <Box component="ul" sx={{ pl: 2, mb: 0 }}>{blockers.map(issue => <li key={issue}>{issue}</li>)}</Box>
        </Alert>
      )}
      {publishedVersions.length > 0 && (
        <Stack spacing={0.75} component="section" aria-label="Versiuni publicate">
          <Typography component="h2" variant="subtitle1">Versiuni publicate</Typography>
          {publishedVersions.map(item => (
            <Button component="a" key={item.number} href={getPublicRegulationUrl(race.id, item.number)} sx={{ alignSelf: "flex-start", maxWidth: "100%", overflowWrap: "anywhere", textAlign: "left" }}>
              {item.fileName} · {date.format(new Date(item.publishedAt))}
            </Button>
          ))}
        </Stack>
      )}
      <Dialog open={confirming} onClose={() => { if (!publishing) setConfirming(false); }}
        aria-labelledby="publication-title" aria-describedby="publication-description">
        <DialogTitle id="publication-title">Publici regulamentul?</DialogTitle>
        <DialogContent>
          <DialogContentText id="publication-description">Pentru {document.raceName}, PDF-ul acestei ciorne va deveni versiunea afișată la înscriere.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button autoFocus disabled={publishing} onClick={() => setConfirming(false)}>Renunță</Button>
          <Button variant="contained" disabled={publishing} onClick={() => void publish(preview.revision)}>
            {publishing ? "Se publică…" : "Confirmă publicarea"}
          </Button>
        </DialogActions>
      </Dialog>
      <Divider />
      <Stack component="article" spacing={2.5} sx={{ maxWidth: 800, mx: "auto", width: "100%", color: "#252525", overflowWrap: "anywhere" }}>
        {document.raceLogo?.startsWith("data:image/") && <Box component="img" src={document.raceLogo} alt="" sx={{ maxWidth: 150, maxHeight: 75, alignSelf: "flex-start", objectFit: "contain" }} />}
        {document.raceLogo && /^https?:\/\//i.test(document.raceLogo) && <a href={document.raceLogo}>Logo-ul cursei</a>}
        <Box>
          <Typography component="h2" variant="h4" color="primary">{document.raceName}</Typography>
          <Typography component="h3" variant="h5" color="primary">Regulament oficial de concurs</Typography>
          <Typography>Competiție OPEN de schi alpin</Typography>
          <Typography>{date.format(new Date(`${document.raceDate}T12:00:00`))}{document.location ? ` | ${document.location}` : ""}</Typography>
          <Typography>Organizator: {document.organizer}</Typography>
        </Box>
        {document.program.length > 0 && (
          <Stack spacing={1}>
            <Typography component="h3" variant="h6" color="primary">Programul oficial al competiției</Typography>
            <RegulationTable headers={["Interval orar", "Activitate"]} rows={document.program.map(row => [row.time, row.name])} />
            <Typography variant="body2">{document.programNote}</Typography>
          </Stack>
        )}
        {document.articles.length > 0 && <TextField select id="regulation-article" label="Mergi la un articol" value=""
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          onChange={event => {
            const heading = window.document.getElementById(`regulation-article-${event.target.value}`);
            heading?.scrollIntoView();
            heading?.focus({ preventScroll: true });
          }}>
          <option value="">Alege un articol</option>
          {document.articles.map(article => <option key={article.number} value={article.number}>{article.number}. {article.title}</option>)}
        </TextField>}
        {document.articles.map(article => (
          <Stack spacing={0.75} component="section" key={article.number}>
            <Typography component="h3" id={`regulation-article-${article.number}`} tabIndex={-1}
              sx={{ scrollMarginTop: 92 }} variant="h6" color="primary">Art. {article.number}. {article.title}</Typography>
            {article.paragraphs.map((paragraph, index) => (
              paragraph.categories ? <RegulationTable key={index} headers={["Categorie", "Sex", "Ani de naștere"]}
                rows={document.categories.map(row => [row.name, row.sex, row.birthYears])} />
                : paragraph.link ? <a key={index} href={paragraph.link.url}>{paragraph.link.label}</a>
                  : <Typography key={index} sx={{ whiteSpace: "pre-line" }}>{paragraph.text}</Typography>
            ))}
          </Stack>
        ))}
        <Stack spacing={0.5} component="section">
          <Typography component="h3" variant="h6" color="primary">Organizator</Typography>
          <Typography>{document.organizer}</Typography>
          <Typography>Campionatul 5C</Typography>
          {document.organizerWebsite && <a href={document.organizerWebsite.url}>{document.organizerWebsite.label}</a>}
          {document.contact && <Typography>{document.contact}</Typography>}
        </Stack>
      </Stack>
    </Stack>
  );
}
