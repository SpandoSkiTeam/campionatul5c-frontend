import { baseUrl } from "@/app/utils/constants";

export type BirthYearGroup = {
  name: string;
  sex: "F" | "M" | "ANY";
  earliestBirthYear: number | null;
  latestBirthYear: number | null;
};

export type Season = { year: number; ageGroups: BirthYearGroup[] };

export type RaceSchedule = {
  startTime: string | null;
  validationStart: string | null;
  validationEnd: string | null;
};

export type OfficialRaceConfiguration = {
  location: string | null;
  technicalMeeting: string | null;
  inspectionStart: string | null;
  inspectionEnd: string | null;
  secondRunStart: string | null;
  awardsTime: string | null;
  awardsConfirmed: boolean;
  raffleConfirmed: boolean;
  entryMode: string | null;
  feeRon: number | null;
  refundPolicy: string | null;
  discipline: string | null;
  runCount: number | null;
  rankingMethod: string | null;
  firstAidConfirmed: boolean;
  firstAidProvider: string | null;
  timingProvider: string | null;
  contact: string | null;
  photoAlbumUrl: string | null;
};

export type RaceDraft = {
  name: string;
  logoUrl: string | null;
  raceDate: string;
  seasonYear: number;
  opensAt: string | null;
  closesAt: string | null;
  schedule?: RaceSchedule | null;
  official?: OfficialRaceConfiguration | null;
};

export type StaffRace = RaceDraft & {
  id: string;
  ageGroups: BirthYearGroup[];
  ageGroupsLocked: boolean;
};

export type Registration = {
  firstName: string;
  lastName: string;
  cnp: string;
  birthDate: string;
  sex: "F" | "M";
  guardianName: string | null;
  contactEmail: string;
  contactPhone: string;
  informationRead: boolean;
  partnerProcessingAccepted: boolean;
  acceptedRegulationVersion?: number;
};

export type Receipt = { raceName: string; ageGroup: string; confirmedAt: string };

export type RegistrationRow = {
  racerId: string;
  firstName: string;
  lastName: string;
  ageGroup: string;
  guardianName: string | null;
  contactEmail: string;
  contactPhone: string;
  confirmedAt: string;
  walkIn: boolean;
  bibNumber: number | null;
  checkedInAt: string | null;
};

export type PublicRace = {
  id: string;
  name: string;
  raceDate: string;
  opensAt: string;
  closesAt: string;
  acceptingRegistrations: boolean;
  logoUrl?: string | null;
  location?: string | null;
  startTime?: string | null;
  regulationVersion?: number | null;
  hasPublicRegulation?: boolean;
};

export const getPublicRegulationUrl = (raceId: string, version?: number | null) =>
  `${baseUrl}/registration/races/${encodeURIComponent(raceId)}/${version ? `regulament/${version}.pdf` : "regulament.pdf"}`;

export const getStaffRegulationUrl = (raceId: string) =>
  `${baseUrl}/staff/races/${encodeURIComponent(raceId)}/regulament/pdf`;

export const getRaceRegistrationUrl = (raceId: string) =>
  new URL(`/inscriere/?cursa=${encodeURIComponent(raceId)}`, window.location.origin).href;

export class RegistrationResponseError extends Error {
  constructor(message: string, readonly status: number, readonly regulationChanged: boolean) {
    super(message);
  }
}

async function publicRequest<T>(path = "", data?: Registration): Promise<T> {
  const response = await fetch(`${baseUrl}/registration/races${path}`, {
    method: data ? "POST" : "GET",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  }).catch(() => { throw new Error("Conexiunea cu serverul nu a reușit. Verifică internetul și încearcă din nou."); });
  if (!response.ok) {
    const problem = await response.json().catch(() => undefined);
    const message = response.status >= 500 ? "Serverul nu a putut procesa cererea. Încearcă din nou peste câteva momente."
      : Array.isArray(problem?.errors) ? problem.errors.join(" ")
      : "Verifică datele și încearcă din nou.";
    throw new RegistrationResponseError(message, response.status, response.status === 409
      && (message.includes("versiunea curentă a regulamentului") || message.includes("după publicarea regulamentului oficial")));
  }
  return response.json();
}

export const listPublicRaces = () => publicRequest<PublicRace[]>();
export const getPublicRace = (id: string) => publicRequest<PublicRace>(`/${encodeURIComponent(id)}`);
export const register = (id: string, entry: Registration) => publicRequest<Receipt>(`/${id}`, entry);
