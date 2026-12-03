import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import { Alert, Box, Button, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";

const formats = ["image/jpeg", "image/png", "image/webp"];
const imagePrefix = "data:image/webp;base64,";
const maxImageBytes = 512 * 1024;

async function prepareLogo(file: File): Promise<string> {
  if (!formats.includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Alege o imagine JPEG, PNG sau WebP de cel mult 10 MB.");
  }

  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Imaginea nu a putut fi deschisă.");
  });
  try {
    const scale = Math.min(1, 800 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Imaginea nu a putut fi procesată.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const logo = canvas.toDataURL("image/webp", 0.85);
    if (!logo.startsWith(imagePrefix) || logo.length > imagePrefix.length + 4 * Math.ceil(maxImageBytes / 3)) {
      throw new Error("Imaginea nu a putut fi optimizată. Alege o imagine mai mică.");
    }
    return logo;
  } finally {
    image.close();
  }
}

export function RaceLogoPreview({ value, size = 56 }: { value?: string | null; size?: number }) {
  return (
    <Box sx={{
      width: size, height: size, flexShrink: 0, borderRadius: 2, overflow: "hidden",
      display: "grid", placeItems: "center", bgcolor: "background.paper", color: "text.secondary",
      border: "1px solid", borderColor: "divider",
    }}>
      {value ? (
        <Box component="img" src={value} alt="" sx={{ width: "100%", height: "100%", objectFit: "contain" }} />
      ) : <AddPhotoAlternateOutlinedIcon aria-hidden="true" />}
    </Box>
  );
}

export default function RaceLogoField({ value, onChange, onProcessing, disabled }: {
  value: string;
  onChange: (value: string) => void;
  onProcessing: (processing: boolean) => void;
  disabled: boolean;
}) {
  const [error, setError] = useState("");
  const uploaded = value.startsWith(imagePrefix);

  async function choose(file?: File) {
    if (!file) return;
    setError("");
    onProcessing(true);
    try {
      onChange(await prepareLogo(file));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Imaginea nu a putut fi procesată.");
    } finally {
      onProcessing(false);
    }
  }

  return (
    <Box component="fieldset" sx={{ m: 0, p: { xs: 1.5, sm: 2 }, minWidth: 0, borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
      <Typography component="legend" variant="subtitle2" sx={{ px: 0.5 }}>Logo-ul cursei</Typography>
      <Stack spacing={1.5}>
        <Stack direction="row" sx={{ gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
          <RaceLogoPreview value={uploaded || /^https?:\/\//i.test(value) ? value : undefined} size={72} />
          <Stack sx={{ gap: 0.75, alignItems: "flex-start" }}>
            <Button component="label" variant="outlined" disabled={disabled} startIcon={<AddPhotoAlternateOutlinedIcon />}
              sx={{ position: "relative", "&:focus-within": { outline: "2px solid", outlineOffset: 3 } }}>
              {uploaded ? "Înlocuiește imaginea" : "Încarcă o imagine"}
              <Box component="input" type="file" aria-label="Imagine pentru logo" accept={formats.join(",")}
                disabled={disabled} sx={{ position: "absolute", inset: 0, opacity: 0, width: "100%", cursor: "pointer" }}
                onChange={event => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  void choose(file);
                }} />
            </Button>
            <Typography variant="caption" color="text.secondary">JPEG, PNG sau WebP · maximum 10 MB</Typography>
          </Stack>
          {value && <Button disabled={disabled} onClick={() => { setError(""); onChange(""); }}>Elimină logo-ul</Button>}
        </Stack>
        {error && <Alert severity="error">{error}</Alert>}
        {!uploaded && <TextField label="Adresă logo (opțional)" type="url" size="small" value={value}
          helperText="Încarcă fișierul pentru a include imaginea în PDF."
          onChange={event => onChange(event.target.value)} disabled={disabled} />}
      </Stack>
    </Box>
  );
}
