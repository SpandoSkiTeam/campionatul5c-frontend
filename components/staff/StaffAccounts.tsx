import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { type FormEvent, useEffect, useState } from "react";
import { createAccount, deactivateAccount, listAccounts, type StaffAccount, type StaffRole } from "./staffApi";

export default function StaffAccounts({ currentAccount }: { currentAccount: StaffAccount }) {
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [role, setRole] = useState<StaffRole>("Admin");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    listAccounts()
      .then(setAccounts)
      .catch(() => setError("Lista conturilor nu este disponibilă."))
      .finally(() => setBusy(false));
  }, []);

  async function addAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setBusy(true);
    try {
      const account = await createAccount(String(data.get("username")), String(data.get("password")), role);
      setAccounts(previous => [...previous, account].sort((a, b) => a.username.localeCompare(b.username)));
      form.reset();
      setRole("Admin");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Contul nu a putut fi creat.");
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(account: StaffAccount) {
    setError("");
    setBusy(true);
    try {
      await deactivateAccount(account.id);
      setAccounts(previous => previous.map(item => item.id === account.id ? { ...item, isActive: false } : item));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Contul nu a putut fi dezactivat.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2.5}>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { md: "minmax(0, 1fr) minmax(0, 300px)" }, gap: 3 }}>
        <Stack component="section" spacing={1.5} aria-labelledby="accounts-title">
          <Typography id="accounts-title" component="h2" variant="h6">Conturi existente</Typography>
          <Stack component="ul" spacing={1} sx={{ listStyle: "none", p: 0, m: 0 }}>
            {accounts.map(account => (
              <Box component="li" key={account.id} sx={{
                display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1, alignItems: "center",
                p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2,
              }}>
                <Box>
                  <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{account.username}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {account.role === "SuperAdmin" ? "Super Admin" : "Admin"}
                    {!account.isActive && " · Inactiv"}
                  </Typography>
                </Box>
                {account.isActive && account.id !== currentAccount.id && (
                  <Button color="error" disabled={busy} onClick={() => deactivate(account)}
                    aria-label={`Dezactivează ${account.username}`}>Dezactivează</Button>
                )}
              </Box>
            ))}
          </Stack>
        </Stack>
        <Stack component="form" onSubmit={addAccount} spacing={2} aria-labelledby="new-account-title"
          sx={{ p: 2, alignSelf: "start", bgcolor: "#f7fbff", border: "1px solid", borderColor: "divider", borderRadius: 2 }}>
          <Typography id="new-account-title" component="h2" variant="h6">Cont nou</Typography>
          <TextField name="username" label="Nume de utilizator" required autoComplete="off" />
          <TextField name="password" label="Parolă inițială" type="password" required autoComplete="new-password" />
          <TextField select label="Rol" value={role} onChange={event => setRole(event.target.value as StaffRole)}>
            <MenuItem value="Admin">Admin</MenuItem>
            <MenuItem value="SuperAdmin">Super Admin</MenuItem>
          </TextField>
          <Button type="submit" variant="contained" disabled={busy}>Creează cont</Button>
        </Stack>
      </Box>
    </Stack>
  );
}
