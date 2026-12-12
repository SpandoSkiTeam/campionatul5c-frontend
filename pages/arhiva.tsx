import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import { Box, Button, Container, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import data from "@/data/archive.json";
import albums from "@/data/archive-albums.json";
import PhotoLibraryOutlined from "@mui/icons-material/PhotoLibraryOutlined";

type Row = { bib: number; name: string; category: string; runs: Partial<Record<string, string>> };
const albumByDate: Record<string, string | undefined> = albums;
const races: { name: string; date: string; rows: Row[] }[] = [
  ...data.races,
  { date: "2023-01-22", name: "Cupa TH Trucks by Spando", rows: [] },
  { date: "2023-02-03", name: "Festivalul de Iarnă Spando susținut de OMV Petrom", rows: [] },
  { date: "2023-03-04", name: "Cupa Banca Transilvania by Spando", rows: [] },
];
const years = [...new Set(races.map(r => r.date.slice(0, 4)))].sort().reverse();
const time = (value?: string) => value?.replace(/^00:(\d\d:\d\d\.\d{3})0*$/, "$1") ?? "—";
function total(row: Row) {
  const times = [row.runs[1] ?? "", row.runs[2] ?? ""];
  if (!times.every(t => t && /^\d\d:\d\d:\d\d/.test(t))) return Infinity;
  return times.reduce((sum, t) => {
    const [h,m,s] = t.split(":").map(Number);
    return sum + Math.round((h*3600 + m*60 + s)*1000);
  }, 0);
}
function duration(ms: number) {
  return Number.isFinite(ms) ? Math.floor(ms/60000) + ":" + ((ms%60000)/1000).toFixed(3).padStart(6,"0") : "—";
}

export default function Archive() {
  const [year, setYear] = useState(years[0]);
  const [choice, setChoice] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const season = races.filter(r => r.date.startsWith(year));
  const race = season.find(r => r.date === choice) ?? season[0];
  const championship = choice === "campionat";
  const album = championship ? undefined : albumByDate[race.date];
  const source = championship ? data.standings : race.rows;
  const categories = [...new Set(source.map(r => r.category))].sort();
  const match = (r: { category: string; name: string }) => (!category || category === r.category)
    && r.name.toLocaleLowerCase("ro").includes(search.trim().toLocaleLowerCase("ro"));
  const legs = [...new Set(race.rows.flatMap(r => Object.keys(r.runs)))].sort();
  const rows = championship
    ? data.standings.filter(match).map(r => [r.rank, r.name, r.category, r.points])
    : race.rows.filter(match).sort((a,b) => a.category.localeCompare(b.category,"ro") || total(a)-total(b) || a.bib-b.bib)
      .map(r => [r.bib, r.name, r.category, ...legs.map(n => time(r.runs[n])), duration(total(r))]);
  const headers = championship ? ["Loc", "Sportiv", "Categorie", "Puncte"] :
    ["Nr.", "Sportiv", "Categorie", ...legs.map(n => "Manșa " + n), "Total M1 + M2"];
  return <Container component="main" maxWidth="lg" sx={{ bgcolor: "white", color: "#14204f", py: 3, my: 2 }}>
    <Head><title>Arhivă rezultate | Campionatul 5C</title></Head>
    <Button component={Link} href="/">Campionatul 5C</Button>
    <Typography variant="h4" component="h1" sx={{my:2}}>Arhivă rezultate</Typography>
    <Stack direction={{xs:"column",md:"row"}} spacing={2}>
      <TextField select label="Sezon" value={year} onChange={e => {setYear(e.target.value); setChoice(""); setCategory(""); setSearch("");}}>
        {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
      </TextField>
      <TextField select label="Competiție" value={championship ? choice : race.date} sx={{flex:1}} onChange={e => {setChoice(e.target.value); setCategory(""); setSearch("");}}>
        {season.map(r => <MenuItem key={r.date} value={r.date}>{r.name}</MenuItem>)}
        {year === "2024" && <MenuItem value="campionat">Clasament campionat 2024</MenuItem>}
      </TextField>
      <TextField select label="Categorie" value={category || "*"} onChange={e => setCategory(e.target.value === "*" ? "" : e.target.value)}>
        <MenuItem value="*">Toate</MenuItem>{categories.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
      </TextField>
      <TextField label="Caută sportiv" value={search} onChange={e => setSearch(e.target.value)} />
    </Stack>
    <Box sx={{my:3}}><Typography component="h2" variant="h6">{championship ? "Clasament campionat 2024" : race.name}</Typography>
      {!championship && <time dateTime={race.date}>{race.date.split("-").reverse().join(".")}</time>}
      {album && <Box sx={{ mt: 1 }}><Button href={album} target="_blank" rel="noopener noreferrer"
        startIcon={<PhotoLibraryOutlined />} variant="outlined">Album foto</Button></Box>}
    </Box>
    {rows.length ? <TableContainer><Table size="small"><TableHead><TableRow>{headers.map(h => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead>
      <TableBody>{rows.map((row,i) => <TableRow key={i}>{row.map((v,j) => <TableCell key={j}>{v}</TableCell>)}</TableRow>)}</TableBody>
    </Table></TableContainer> : <Typography>{source.length ? "Niciun rezultat pentru filtrele selectate." : "Fără rezultate înregistrate."}</Typography>}
  </Container>;
}
