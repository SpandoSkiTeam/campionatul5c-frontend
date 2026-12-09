import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EmojiEventsOutlined from "@mui/icons-material/EmojiEventsOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import GroupOutlined from "@mui/icons-material/GroupOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import AccountCircleOutlined from "@mui/icons-material/AccountCircleOutlined";
import MenuOutlined from "@mui/icons-material/MenuOutlined";
import {
  Avatar, Box, Button, Drawer, IconButton, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Menu, MenuItem, Paper, Divider, Stack, Typography,
} from "@mui/material";
import { type ReactNode, useEffect, useRef, useState } from "react";
import RaceWorkspace from "./RaceWorkspace";
import StaffAccounts from "./StaffAccounts";
import { type StaffAccount } from "./staffApi";

const sections = [
  { id: "seasons", label: "Setări sezon", icon: CalendarMonthOutlined, superAdmin: true },
  { id: "races", label: "Setări curse", icon: EmojiEventsOutlined, superAdmin: true },
  { id: "race-day", label: "Înscrieri și check-in", icon: FactCheckOutlined, superAdmin: false },
  { id: "users", label: "Conturi de personal", icon: GroupOutlined, superAdmin: true },
] as const;

type AdminSection = typeof sections[number]["id"];

export default function AdminDashboard({ account, busy, onPassword, onLogout, notice }: {
  account: StaffAccount;
  busy: boolean;
  onPassword: () => void;
  onLogout: () => void;
  notice: ReactNode;
}) {
  const isSuperAdmin = account.role === "SuperAdmin";
  const [section, setSection] = useState<AdminSection>(isSuperAdmin ? "races" : "race-day");
  const [dirty, setDirty] = useState(false);
  const focusOnDrawerExit = useRef(false);
  const mainHeading = useRef<HTMLHeadingElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountMenu, setAccountMenu] = useState<HTMLElement | null>(null);
  const availableSections = sections.filter(item => isSuperAdmin || !item.superAdmin);
  const currentSection = availableSections.find(item => item.id === section) ?? availableSections[0];
  const roleName = isSuperAdmin ? "Super Admin" : "Admin";

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function openSection(id: AdminSection) {
    if (id !== currentSection.id) {
      if (dirty && !window.confirm("Schimbi secțiunea și renunți la modificările nesalvate?")) return;
      setDirty(false);
      setSection(id);
      window.scrollTo(0, 0);
      if (drawerOpen) focusOnDrawerExit.current = true;
      else requestAnimationFrame(() => mainHeading.current?.focus());
    }
    setDrawerOpen(false);
  }

  const navigation = (
    <Box component="nav" aria-label="Administrare" sx={{ display: "flex", flex: 1 }}>
      <List disablePadding sx={{ display: "flex", flexDirection: "column", flex: 1, gap: 0.5 }}>
        {availableSections.map(({ id, label, icon: Icon }) => (
          <ListItem key={id} disablePadding sx={{ mt: id === "users" ? "auto" : 0 }}><ListItemButton selected={id === currentSection.id}
            aria-current={id === currentSection.id ? "page" : undefined}
            onClick={() => openSection(id)}
            sx={{
              borderRadius: 2, minHeight: 46, px: 1.5, color: "#e5eefb", flexGrow: 0,
              transition: "none",
              "&.Mui-focusVisible": { outline: "2px solid #68cdef", outlineOffset: 2 },
              "&:hover": { bgcolor: "rgba(255,255,255,0.10)" },
              "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "#e7f2fc", color: "primary.main" },
            }}>
            <ListItemIcon sx={{ color: "inherit", minWidth: 34 }}><Icon fontSize="small" /></ListItemIcon>
            <ListItemText primary={label} slotProps={{ primary: { variant: "body2", sx: { fontWeight: 700 } } }} />
          </ListItemButton></ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <>
      <Box component="a" href="#staff-section" sx={{ position: "fixed", left: 12, top: 8, p: 1.5, borderRadius: 1,
        bgcolor: "background.paper", color: "primary.main", zIndex: theme => theme.zIndex.modal + 1,
        transform: "translateY(-180%)", "&:focus": { transform: "none" } }}>Sari la conținut</Box>
      <Paper component="header" square elevation={0} sx={{
        position: "sticky", top: 0, zIndex: theme => theme.zIndex.appBar,
        borderBottom: "1px solid", borderColor: "divider",
      }}>
        <Stack direction="row" sx={{
          alignItems: "center", justifyContent: "space-between", gap: 1, minHeight: { xs: 64, md: 76 },
          maxWidth: 1440, mx: "auto", px: { xs: 1.5, sm: 3, lg: 4 },
        }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: { xs: 1, sm: 2 }, minWidth: 0 }}>
            <IconButton aria-label="Deschide meniul" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}
              sx={{ display: { md: "none" }, color: "primary.main" }}><MenuOutlined /></IconButton>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h5" component="p" color="primary" noWrap sx={{ fontSize: { xs: "1.1rem", sm: "1.55rem" } }}>
                Campionatul 5C
              </Typography>
              <Typography variant="caption" color="text.secondary">Administrare</Typography>
            </Box>
          </Stack>
          <Button
            id="admin-account-trigger" aria-label={`Contul ${account.username} ${roleName}`} aria-haspopup="menu"
            aria-controls={accountMenu ? "admin-account-menu" : undefined} aria-expanded={accountMenu ? true : undefined}
            onClick={event => setAccountMenu(event.currentTarget)}
            endIcon={<ExpandMore fontSize="small" />}
            sx={{ flexShrink: 0, px: { xs: 0.75, sm: 1.5 }, py: 0.75 }}>
            <Avatar aria-hidden="true" sx={{ width: 36, height: 36, bgcolor: "#e7f2fc", color: "primary.main", fontSize: "0.95rem", fontWeight: 700 }}>
              <AccountCircleOutlined fontSize="small" />
            </Avatar>
            <Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "left", ml: 1.25, maxWidth: 160 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{account.username}</Typography>
              <Typography variant="caption" color="text.secondary">{" "}{roleName}</Typography>
            </Box>
          </Button>
          <Menu anchorEl={accountMenu} open={Boolean(accountMenu)} onClose={() => setAccountMenu(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{ list: { id: "admin-account-menu", "aria-labelledby": "admin-account-trigger" } }}>
            <MenuItem onClick={() => { setAccountMenu(null); onPassword(); }} disabled={busy}>
              <ListItemIcon><LockOutlined fontSize="small" /></ListItemIcon>Schimbă parola
            </MenuItem>
            <MenuItem onClick={() => { setAccountMenu(null); onLogout(); }} disabled={busy}>
              <ListItemIcon><LogoutOutlined fontSize="small" /></ListItemIcon>Deconectare
            </MenuItem>
          </Menu>
        </Stack>
      </Paper>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}
        slotProps={{ paper: { sx: { width: "min(290px, 90vw)", bgcolor: "primary.main", p: 2 }, "aria-label": "Meniu de administrare" },
          transition: { onExited: () => {
            if (focusOnDrawerExit.current) mainHeading.current?.focus();
            focusOnDrawerExit.current = false;
          } },
        }}
        sx={{ display: { md: "none" } }}>
        {drawerOpen && navigation}
      </Drawer>

      <Box sx={{
        maxWidth: 1440, mx: "auto", px: { xs: 1.5, sm: 3, lg: 4 }, py: { xs: 2, md: 3.5 },
        display: "grid", gridTemplateColumns: { md: "228px minmax(0, 1fr)", lg: "248px minmax(0, 1fr)" },
        gap: { md: 3, lg: 4 }, alignItems: "start",
      }}>
        <Paper component="aside" elevation={0} sx={{
          display: { xs: "none", md: "flex" }, bgcolor: "primary.main", p: 1.5, position: "sticky", top: 100,
          minHeight: "max(244px, calc(100dvh - 132px))",
        }}>
          {navigation}
        </Paper>
        <Box component="main" sx={{ minWidth: 0 }}>
          <Paper elevation={0} sx={{ overflow: "clip", border: "1px solid", borderColor: "divider" }}>
            <Box sx={{ px: { xs: 2, sm: 3.5 }, py: { xs: 2, sm: 2.75 }, bgcolor: "#f7fbff" }}>
              <Typography variant="h5" component="h1" id="staff-section" sx={{ scrollMarginTop: 88 }} ref={mainHeading} tabIndex={-1} color="primary">{currentSection.label}</Typography>
            </Box>
            <Divider />
            <Stack spacing={2.5} sx={{ p: { xs: 2, sm: 3.5 } }}>
              {notice}
              {currentSection.id === "users" ? <StaffAccounts currentAccount={account} />
                : <RaceWorkspace role={account.role} section={currentSection.id} dirty={dirty} onDirty={setDirty} />}
            </Stack>
          </Paper>
        </Box>
      </Box>
    </>
  );
}
