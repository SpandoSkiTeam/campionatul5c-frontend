import { IconButton, Tooltip } from "@mui/material";
import type { ReactNode } from "react";

export default function StaffActionIcon({ label, subject, icon, onClick, color = "primary", disabled = false, hint }: {
  label: string;
  subject: string;
  icon: ReactNode;
  onClick: () => void;
  color?: "primary" | "success" | "error";
  disabled?: boolean;
  hint?: string;
}) {
  const button = (
    <IconButton type="button" aria-label={`${label} · ${subject}`} color={color} disabled={disabled}
      onClick={onClick} sx={{
        width: 44, height: 44, border: "1px solid", borderColor: "divider", borderRadius: 2,
        "&.Mui-focusVisible": { outline: "2px solid #0b7195", outlineOffset: 2 },
      }}>
      {icon}
    </IconButton>
  );

  return (
    <Tooltip title={hint ?? label} describeChild arrow>
      {disabled ? <span style={{ display: "inline-flex" }}>{button}</span> : button}
    </Tooltip>
  );
}
