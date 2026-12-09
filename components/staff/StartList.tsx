import { Alert, Button, Checkbox, FormControlLabel, List, ListItem, Stack, Typography } from "@mui/material";
import { type FormEvent, useState } from "react";
import { type RaceDayView, raceDayRequest } from "./raceDayApi";
import { windowDate } from "@/components/registration/RegistrationLayout";

export default function StartList({ raceId, view, refresh }: {
  raceId: string;
  view: RaceDayView;
  refresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = view.startList;
  const entries = new Map(view.entries.map(entry => [entry.racerId, entry]));

  async function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const checks = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await raceDayRequest(raceId, "start-list/approve", {
        revision: list.revision,
        technicalApproved: checks.has("technicalApproved"),
        timingApproved: checks.has("timingApproved"),
      });
      await refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Lista nu a putut fi validată.");
      await refresh().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  return <Stack spacing={2}>
    <Typography>Lista este ordonată după numărul de concurs. Verificați numărul fiecărui participant în zona de Start. Ordinea efectivă poate avea excepții.</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    {!list.entries.length && <Alert severity="info">Lista include participanții cu check-in validat și număr atribuit.</Alert>}
    {list.isCurrent && list.approvedAt && <Alert severity="success">Listă oficială validată la {windowDate.format(new Date(list.approvedAt))}.</Alert>}
    {!list.isCurrent && list.approvedAt && <Alert severity="warning">Lista s-a schimbat după ultima validare. Verificați modificările înainte de a valida din nou.</Alert>}
    <List dense disablePadding aria-label="Ordine de start">
      {list.entries.map(({ racerId, number }) => {
        const entry = entries.get(racerId);
        return <ListItem key={racerId} divider disableGutters>{number} · {entry?.lastName} {entry?.firstName} · {entry?.ageGroup}</ListItem>;
      })}
    </List>
    {list.entries.length > 0 && !list.isCurrent && <Stack key={list.revision} component="form" onSubmit={approve}>
      <FormControlLabel control={<Checkbox name="technicalApproved" required />} label="Echipa tehnică a verificat lista." />
      <FormControlLabel control={<Checkbox name="timingApproved" required />} label="Echipa de cronometraj a verificat lista." />
      <Button type="submit" variant="contained" disabled={busy}>Validează lista oficială de start</Button>
    </Stack>}
  </Stack>;
}
