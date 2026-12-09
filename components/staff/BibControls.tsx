import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import { type FormEvent, useState } from "react";
import { raceDayRequest, type RaceDayView } from "./raceDayApi";

type Props = {
  raceId: string;
  view: RaceDayView;
  canEditShared: boolean;
  refresh: () => Promise<void>;
};

function UnavailableNumbers({ label, numbers, save, busy }: {
  label: string;
  numbers: number[];
  save: (numbers: number[]) => Promise<void>;
  busy: boolean;
}) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const tokens = String(data.get("numbers")).trim().split(/[\s,;]+/).filter(Boolean);
    await save(tokens.map(token => /^\d+$/.test(token) ? Number(token) : 0));
  }

  return (
    <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={submit}>
      <TextField name="numbers" label={label} defaultValue={numbers.join(", ")} fullWidth
        helperText="Separă numerele prin virgulă. Lasă câmpul gol pentru a șterge lista." />
      <Button type="submit" disabled={busy} variant="outlined">Salvează</Button>
    </Stack>
  );
}

export default function BibControls({ raceId, view, canEditShared, refresh }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function run(operation: () => Promise<string>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const notice = await operation();
      await refresh();
      setMessage(notice);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Modificarea nu a reușit.");
    } finally {
      setBusy(false);
    }
  }

  const save = (path: string, numbers: number[]) => run(async () => {
    if (numbers.some(number => number < 1 || number > 2_147_483_647))
      throw new Error("Introdu numere de concurs pozitive, separate prin virgulă.");
    await raceDayRequest(raceId, path, { numbers });
    return "Lista numerelor indisponibile a fost salvată.";
  });

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}
      {canEditShared ? <UnavailableNumbers key={view.sharedUnavailable.join(",")} label="Numere indisponibile la toate cursele"
        numbers={view.sharedUnavailable} save={values => save("bibs/shared-unavailable", values)} busy={busy} />
        : <Typography>Indisponibile din setul comun: {view.sharedUnavailable.join(", ") || "Niciunul"}</Typography>}
      <UnavailableNumbers key={view.raceUnavailable.join(",") + "-race"} label="Numere indisponibile la această cursă"
        numbers={view.raceUnavailable} save={values => save("bibs/unavailable", values)} busy={busy} />
      <Button variant="contained" disabled={busy} onClick={() => run(async () => {
        const { count } = await raceDayRequest<{ count: number }>(raceId, "bibs/assign", {});
        return count === 0 ? "Toate înscrierile au deja un număr." : `Numere nou atribuite: ${count}.`;
      })}>Atribuie numere de concurs participanților fără număr</Button>
    </Stack>
  );
}
