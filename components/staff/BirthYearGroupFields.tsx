import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { Box, Button, IconButton, MenuItem, Stack, TextField } from "@mui/material";
import { type BirthYearGroup } from "@/components/registration/registrationApi";

export default function BirthYearGroupFields({ groups, onChange, year, disabled }: {
  groups: BirthYearGroup[];
  onChange: (groups: BirthYearGroup[]) => void;
  year: number;
  disabled: boolean;
}) {
  function update(index: number, patch: Partial<BirthYearGroup>) {
    onChange(groups.map((group, position) => position === index ? { ...group, ...patch } : group));
  }

  return (
    <Stack spacing={1.5} component="fieldset" disabled={disabled} sx={{ m: 0, p: 0, border: 0, minWidth: 0 }}>
      {groups.map((group, index) => (
        <Box key={index} role="group" aria-label={group.name || `Categorie ${index + 1}`}
          sx={{ display: "grid", gap: 1.5, alignItems: "center", p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2,
            gridTemplateColumns: { xs: "minmax(0, 1fr) minmax(0, 1fr) auto", lg: "minmax(9rem, 2fr) minmax(7rem, 1fr) repeat(2, minmax(7.5rem, 1fr)) auto" } }}>
          <TextField required size="small" label="Nume categorie" value={group.name} disabled={disabled}
            sx={{ gridColumn: { xs: "1 / 3", lg: "auto" } }} slotProps={{ htmlInput: { maxLength: 80 } }}
            onChange={event => update(index, { name: event.target.value })} />
          <TextField select size="small" label="Sex" value={group.sex} disabled={disabled}
            sx={{ gridColumn: { xs: "1 / -1", lg: "auto" } }}
            onChange={event => update(index, { sex: event.target.value as BirthYearGroup["sex"] })}>
            <MenuItem value="F">Feminin</MenuItem>
            <MenuItem value="M">Masculin</MenuItem>
            <MenuItem value="ANY">Toate</MenuItem>
          </TextField>
          <TextField size="small" type="number" label="De la anul" value={group.earliestBirthYear ?? ""} disabled={disabled}
            slotProps={{ htmlInput: { min: 1700, max: group.latestBirthYear ?? (year || 2199), step: 1 } }}
            onChange={event => update(index, { earliestBirthYear: event.target.value ? Number(event.target.value) : null })} />
          <TextField required size="small" type="number" label="Până la anul" value={group.latestBirthYear ?? ""} disabled={disabled}
            slotProps={{ htmlInput: { min: group.earliestBirthYear ?? 1700, max: year || 2199, step: 1 } }}
            onChange={event => update(index, { latestBirthYear: event.target.value ? Number(event.target.value) : null })} />
          <IconButton aria-label={`Șterge categoria ${group.name || index + 1}`} disabled={disabled}
            sx={{ gridColumn: { xs: 3, lg: "auto" }, gridRow: { xs: 1, lg: "auto" } }}
            onClick={() => onChange(groups.filter((_, position) => position !== index))}>
            <DeleteOutlineIcon />
          </IconButton>
        </Box>
      ))}
      <Button startIcon={<AddIcon />} sx={{ alignSelf: "flex-start" }} disabled={disabled}
        onClick={() => onChange([...groups, { name: "", sex: "ANY", earliestBirthYear: null, latestBirthYear: null }])}>
        Adaugă o categorie
      </Button>
    </Stack>
  );
}
