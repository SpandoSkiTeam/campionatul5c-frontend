import { Alert, Button, Checkbox, FormControlLabel, Stack, TextField } from "@mui/material";
import { type FormEvent, useState } from "react";
import { type Receipt, type Registration } from "./registrationApi";

export default function RegistrationForm({ submit, regulationVersion }: {
  submit: (entry: Registration) => Promise<Receipt>;
  regulationVersion?: number | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setError("");
    setReceipt(null);
    try {
      const result = await submit({
        firstName: String(fields.get("firstName")).trim(),
        lastName: String(fields.get("lastName")).trim(),
        cnp: String(fields.get("cnp")).trim(),
        birthDate: String(fields.get("birthDate")),
        guardianName: String(fields.get("guardianName")).trim() || null,
        contactEmail: String(fields.get("contactEmail")).trim(),
        contactPhone: String(fields.get("contactPhone")).trim(),
        informationRead: fields.has("informationRead"),
        acceptedRegulationVersion: fields.has("regulationAccepted") ? regulationVersion ?? undefined : undefined,
      });
      form.reset();
      setReceipt(result);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Înscrierea nu a putut fi confirmată.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack component="form" method="post" onSubmit={onSubmit} spacing={2} autoComplete="off">
      {error && <Alert severity="error">{error}</Alert>}
      {receipt && <Alert severity="success">Înscriere confirmată la {receipt.raceName}, categoria {receipt.ageGroup}.</Alert>}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField name="lastName" label="Nume concurent" fullWidth required slotProps={{ htmlInput: { maxLength: 100 } }} />
        <TextField name="firstName" label="Prenume concurent" fullWidth required slotProps={{ htmlInput: { maxLength: 100 } }} />
      </Stack>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField name="cnp" label="CNP concurent" required fullWidth
          slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]{13}", maxLength: 13 } }} />
        <TextField name="birthDate" label="Data nașterii" type="date" required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
      </Stack>
      <TextField name="guardianName" label="Nume părinte sau tutore" helperText="Obligatoriu pentru concurenții minori."
        slotProps={{ htmlInput: { maxLength: 120 } }} />
      <TextField name="contactEmail" label="E-mail de contact" type="email" required slotProps={{ htmlInput: { maxLength: 254 } }} />
      <TextField name="contactPhone" label="Telefon de contact" type="tel" required slotProps={{ htmlInput: { maxLength: 40 } }} />
      <FormControlLabel control={<Checkbox name="informationRead" required />} label="Am citit informațiile de înscriere." />
      {regulationVersion && <FormControlLabel control={<Checkbox name="regulationAccepted" required />}
        label={`Am citit și accept regulamentul oficial de concurs, versiunea ${regulationVersion}.`} />}
      <Button type="submit" variant="contained" disabled={busy}>Confirmă înscrierea</Button>
    </Stack>
  );
}
