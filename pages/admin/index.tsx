import {
  Alert, Box, Button, createTheme, Dialog, DialogActions, DialogContent, DialogTitle, Paper,
  Stack, TextField, ThemeProvider, Typography,
} from "@mui/material";
import Head from "next/head";
import { type FormEvent, useEffect, useRef, useState } from "react";
import AdminDashboard from "@/components/staff/AdminDashboard";
import { changePassword, getSession, login, logout, type StaffAccount } from "@/components/staff/staffApi";

const adminTheme = createTheme({
  palette: {
    primary: { main: "#14204f" },
    divider: "#d8e6f4",
    text: { primary: "#172447", secondary: "#51627f" },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: { styleOverrides: { root: { minHeight: 44, transition: "none", "&.Mui-focusVisible": { outline: "2px solid #0b7195", outlineOffset: 2 } } } },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: "#8292a4" } } },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
  },
  typography: {
    h4: { fontFamily: '"Clab-Black", Georgia, serif' },
    h5: { fontFamily: '"Clab-Black", Georgia, serif' },
    button: { textTransform: "none", fontWeight: 700 },
  },
});

export default function AdminPage() {
  const noticeRef = useRef<HTMLDivElement>(null);
  const [account, setAccount] = useState<StaffAccount | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    getSession()
      .then(setAccount)
      .catch(() => setError("Conectarea la zona de administrare nu este disponibilă."))
      .finally(() => setBusy(false));
  }, []);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const session = await login(String(data.get("username")), String(data.get("password")));
      if (session) setAccount(session);
      else setError("Autentificarea nu a reușit. Verifică datele și încearcă din nou.");
    } catch {
      setError("Autentificarea nu este disponibilă.");
    } finally {
      const password = form.elements.namedItem("password");
      if (password instanceof HTMLInputElement) password.value = "";
      setBusy(false);
      requestAnimationFrame(() => noticeRef.current?.focus());
    }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("newPassword") !== data.get("confirmPassword")) {
      setPasswordError("Cele două parole noi trebuie să fie identice.");
      return;
    }
    setPasswordError("");
    setSuccess("");
    setBusy(true);
    try {
      await changePassword(String(data.get("currentPassword")), String(data.get("newPassword")));
      setPasswordOpen(false);
      setSuccess("Parola a fost schimbată.");
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Parola nu a putut fi schimbată.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await logout();
      setAccount(null);
    } catch {
      setError("Deconectarea nu a reușit.");
    } finally {
      setBusy(false);
    }
  }

  const notice = (
    <>
      {error && <Alert ref={noticeRef} tabIndex={-1} severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}
    </>
  );

  return (
    <ThemeProvider theme={adminTheme}>
      <Head><title>Administrare Campionatul 5C</title></Head>
      <Box sx={{ minHeight: "100dvh", bgcolor: "rgba(235, 244, 251, 0.76)", color: "text.primary" }}>
        {account ? (
          <AdminDashboard key={account.id} account={account} busy={busy} onLogout={signOut} notice={notice}
            onPassword={() => { setError(""); setPasswordError(""); setSuccess(""); setPasswordOpen(true); }} />
        ) : (
          <Box component="main" sx={{ px: 2, py: { xs: 5, sm: 8 } }}>
            <Paper elevation={0} sx={{ maxWidth: 450, mx: "auto", px: { xs: 2.5, sm: 4 }, py: 4, border: "1px solid", borderColor: "divider" }}>
              <Stack spacing={2.5} component="form" onSubmit={submitLogin} aria-busy={busy}>
                <Box>
                  <Typography variant="h4" component="h1" color="primary">Campionatul 5C</Typography>
                  <Typography color="text.secondary">Administrare</Typography>
                </Box>
                {notice}
                <TextField name="username" label="Nume de utilizator" required autoComplete="username" />
                <TextField name="password" label="Parolă" type="password" required autoComplete="current-password" />
                <Button type="submit" variant="contained" disabled={busy}>{busy ? "Se verifică sesiunea…" : "Autentificare"}</Button>
              </Stack>
            </Paper>
          </Box>
        )}
      </Box>
      <Dialog open={passwordOpen && Boolean(account)} onClose={() => { if (!busy) setPasswordOpen(false); }}
        fullWidth maxWidth="xs" aria-labelledby="change-password-title">
        <Box component="form" onSubmit={submitPassword}>
          <DialogTitle id="change-password-title">Schimbă parola</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {passwordError && <Alert severity="error">{passwordError}</Alert>}
              <TextField name="currentPassword" label="Parolă actuală" type="password" required autoComplete="current-password" autoFocus />
              <TextField name="newPassword" label="Parolă nouă" type="password" required autoComplete="new-password"
                helperText="Cel puțin 12 caractere." slotProps={{ htmlInput: { minLength: 12 } }} />
              <TextField name="confirmPassword" label="Confirmă parola nouă" type="password" required autoComplete="new-password" />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPasswordOpen(false)} disabled={busy}>Renunță</Button>
            <Button type="submit" variant="contained" disabled={busy}>Schimbă parola</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </ThemeProvider>
  );
}
