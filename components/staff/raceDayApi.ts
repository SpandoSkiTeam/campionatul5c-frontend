import { type RegistrationRow } from "@/components/registration/registrationApi";
import { staffRequest } from "./staffApi";

export type SigningSheetSummary = { id: string; number: number; version: string; issuedAt: string | null };
export type SigningSheet = {
  sheet: SigningSheetSummary;
  raceName: string;
  raceDate: string;
  rows: { racerId: string; bib: number; ageGroup: string; racerName: string; guardianName: string | null; previousBib: number | null }[];
};
export type RaceDayView = {
  entries: RegistrationRow[];
  sharedUnavailable: number[];
  raceUnavailable: number[];
  sheets: SigningSheetSummary[];
  isRaceDay: boolean;
  startList: {
    entries: { racerId: string; number: number }[];
    revision: string;
    approvedAt: string | null;
    isCurrent: boolean;
  };
};

export function raceDayRequest<T>(id: string, operation = "", data?: object) {
  return staffRequest<T>(`races/${id}/race-day${operation ? "/" + operation : ""}`, data);
}
