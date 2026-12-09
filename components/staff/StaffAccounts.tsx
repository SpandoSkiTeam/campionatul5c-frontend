import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { type FormEvent, useEffect, useState } from "react";
import { createAccount, deactivateAccount, listAccounts, type StaffAccount, type StaffRole } from "./staffApi";

export default function StaffAccounts({ currentAccount }: { currentAccount: StaffAccount }) {
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [role, setRole] = useState<StaffRole>("Admin");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState<StaffAccount>();
  const [deactivateError, setDeactivateError] = useState("");

  async function refresh() {
    setLoadError(false);
    try {
      setAccounts(await listAccounts());
      setLoaded(true);
    } catch { setLoadError(true); }
  }

  useEffect(() => {
    listAccounts().then(setAccounts).then(() => setLoaded(true)).catch(() => setLoadError(true));
  }, []);

  async function addAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setNotice("");
    if (data.get("password") !== data.get("passwordConfirmation")) {
      setError("Cele două parole trebuie să fie identice.");
      return;
    }
    const username = String(data.get("username") ?? "").trim();
    if (!username) { setError("Completează numele de utilizator."); return; }
    setBusy(true);
    try {
      const account = await createAccount(username, String(data.get("password")), role);
      setAccounts(previous => [...previous, account].sort((a, b) => a.username.localeCompare(b.username)));
      form.reset();
      setRole("Admin");
      setNotice(`Contul „${account.username}” a fost creat.`);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Contul nu a putut fi creat.");
    } finally { setBusy(false); }
  }

  async function deactivate(account: StaffAccount) {
    if (busy) return;
    setDeactivateError("");
    setBusy(true);
    try {
      await deactivateAccount(account.id);
      setAccounts(previous => previous.map(item => item.id === account.id ? { ...item, isActive: false } : item));
      setNotice(`Contul „${account.username}” a fost dezactivat.`);
      setPending(undefined);
    } catch (problem) {
      setDeactivateError(problem instanceof Error ? problem.message : "Contul nu a putut fi dezactivat.");
    } finally { setBusy(false); }
  }

  return (
    <Stack spacing={2.5}>
      {notice && <Alert severity="success">{notice}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { md: "minmax(0, 1fr) minmax(0, 320px)" }, gap: 3 }}>
        <Stack component="section" spacing={1.5} aria-labelledby="accounts-title">
          <Typography id="accounts-title" component="h2" variant="h6">Conturi existente</Typography>
          {!loaded && (loadError ? <Alert severity="error" action={<Button onClick={() => void refresh()}>Reîncearcă</Button>}>
            Lista conturilor nu este disponibilă.
          </Alert> : <LinearProgress aria-label="Se încarcă lista conturilor" />)}
          {loaded && accounts.length === 0 && <Alert severity="info">Nu există conturi de afișat.</Alert>}
          {accounts.length > 0 && <Stack component="ul" spacing={1} sx={{ listStyle: "none", p: 0, m: 0 }}>
            {accounts.map(account => (
              <Box component="li" key={account.id} sx={{
                display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 1, alignItems: "center",
                p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2,
              }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>{account.username}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {account.role === "SuperAdmin" ? "Super Admin" : "Admin"}{account.id === currentAccount.id && " · Contul tău"}
                  </Typography>
                </Box>
                {!account.isActive && <Chip label="Inactiv" size="small" variant="outlined" />}
                {account.isActive && account.id !== currentAccount.id && (
                  <Button color="error" disabled={busy} onClick={() => { setDeactivateError(""); setPending(account); }}
                    aria-label={`Dezactivează ${account.username}`}>Dezactivează</Button>
                )}
              </Box>
            ))}
          </Stack>}
        </Stack>
        <Stack component="form" onSubmit={addAccount} spacing={2} aria-labelledby="new-account-title" aria-busy={busy}
          sx={{ p: 2, alignSelf: "start", bgcolor: "#f7fbff", border: "1px solid", borderColor: "divider", borderRadius: 2 }}>
          <Typography id="new-account-title" component="h2" variant="h6">Cont nou</Typography>
          <TextField name="username" label="Nume de utilizator" required autoComplete="off" disabled={busy} />
          <TextField name="password" label="Parolă inițială" type="password" required autoComplete="new-password" disabled={busy}
            helperText="Cel puțin 12 caractere." slotProps={{ htmlInput: { minLength: 12 } }} />
          <TextField name="passwordConfirmation" label="Confirmă parola inițială" type="password" required autoComplete="new-password" disabled={busy} />
          <TextField id="staff-role" select label="Rol" value={role} disabled={busy} onChange={event => setRole(event.target.value as StaffRole)}>
            <MenuItem value="Admin">Admin</MenuItem>
            <MenuItem value="SuperAdmin">Super Admin</MenuItem>
          </TextField>
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" disabled={busy || !loaded}>{busy ? "Se salvează…" : "Creează cont"}</Button>
        </Stack>
      </Box>
      <Dialog open={Boolean(pending)} onClose={() => { if (!busy) setPending(undefined); }}
        aria-labelledby="staff-deactivate-title" aria-describedby="staff-deactivate-body">
        <DialogTitle id="staff-deactivate-title">Dezactivezi contul?</DialogTitle>
        <DialogContent>
          <DialogContentText id="staff-deactivate-body">Contul „{pending?.username}” își va pierde accesul la administrare.</DialogContentText>
          {deactivateError && <Alert severity="error" sx={{ mt: 2 }}>{deactivateError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button autoFocus disabled={busy} onClick={() => setPending(undefined)}>Renunță</Button>
          <Button color="error" variant="contained" disabled={busy || !pending}
            onClick={() => { if (pending) void deactivate(pending); }}>Dezactivează contul</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
