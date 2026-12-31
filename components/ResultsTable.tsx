import React, { useState } from "react";
import { DataGrid, GridCellParams } from "@mui/x-data-grid";
import { Icon } from "@mui/material";
import {
  getTotalTime,
  mapRunStatus,
  timeStringToMilliseconds,
} from "@/app/utils/utils";

const renderRunCell = (run: 1 | 2) => function RunCell({ row }: GridCellParams) {
  const status = run === 1 ? row.statusRun1 : row.statusRun2;
  const time = run === 1 ? row.runTimeRun1 : row.runTimeRun2;
  if (!status) return null;
  const label = status.text === "Finalizat" && time ? time
    : status.text === "DSQ" && time ? `DSQ · ${time}` : status.text;
  return <div style={{ color: status.color, display: "flex", alignItems: "center", gap: 8 }} title={status.description}>
    <Icon aria-hidden="true">{status.iconName}</Icon><span>{label}</span>
  </div>;
};

const renderTotalTimeCell = (params: GridCellParams) => {
  // Similar implementation for Run 2
  const row = params.row;
  return (
    <div
      style={{
        color: "green",
        display: "flex",
        alignItems: "center",
      }}
    >
      {row.totalTime && row.totalTime != "N/A" && <Icon>{"check_circle"}</Icon>}
      <span style={{ marginLeft: 8 }}>{row.totalTime || ""}</span>
    </div>
  );
};

const runTimeComparator = (a, b) => {
  if (!a || !b) return a ? -1 : b ? 1 : 0;
  return timeStringToMilliseconds(a) - timeStringToMilliseconds(b);
};

const displayTime = (time?: string) => {
  if (!time) return null;
  const milliseconds = timeStringToMilliseconds(time);
  return Number.isFinite(milliseconds) && milliseconds >= 0 ? getTotalTime(time) : null;
};

const processRows = (runs, registrations, selectedAgeGroup, searchFilter) => {
  type ResultRow = {
    id: string; racerNumber: number | null; birthYear?: number; racerName: string; category: string;
    statusRun1?: ReturnType<typeof mapRunStatus>; statusRun2?: ReturnType<typeof mapRunStatus>;
    runTimeRun1: string | null; runTimeRun2: string | null; totalTime: string | null; place: number | null;
  };
  const rows = new Map<string, ResultRow>();
  for (const entry of registrations) {
    rows.set(entry.racerId, {
      id: entry.racerId, racerNumber: entry.racerNumber, category: entry.category,
      racerName: `${entry.lastName ?? ""} ${entry.firstName ?? ""}`.trim(),
      runTimeRun1: null, runTimeRun2: null, totalTime: null, place: null,
    });
  }
  for (const run of runs) {
    if (!run.racer || (run.runNumber !== 1 && run.runNumber !== 2)) continue;
    const row: ResultRow = rows.get(run.racerId) ?? {
      id: run.racerId, racerNumber: run.racerNumber, birthYear: run.racer.birthYear,
      racerName: `${run.racer.lastName ?? ""} ${run.racer.firstName ?? ""}`.trim(),
      category: run.racer.category, runTimeRun1: null, runTimeRun2: null, totalTime: null, place: null,
    };
    const status = mapRunStatus(run.status);
    row.racerNumber = run.racerNumber;
    row.birthYear = run.racer.birthYear;
    const time = run.status === 2 || run.status === 3 ? displayTime(run.runTime) : null;
    if (run.runNumber === 1) {
      row.statusRun1 = status;
      row.runTimeRun1 = time;
    } else {
      row.statusRun2 = status;
      row.runTimeRun2 = time;
    }
    rows.set(run.racerId, row);
  }

  const categories = new Map<string, ResultRow[]>();
  for (const row of rows.values()) {
    if (row.statusRun1?.text !== "Finalizat" || row.statusRun2?.text !== "Finalizat" ||
      !row.runTimeRun1 || !row.runTimeRun2) continue;
    row.totalTime = getTotalTime(row.runTimeRun1, row.runTimeRun2);
    const category = categories.get(row.category) ?? [];
    category.push(row);
    categories.set(row.category, category);
  }

  for (const category of categories.values()) {
    category.sort((a, b) => runTimeComparator(a.totalTime, b.totalTime));
    let place = 1;
    category.forEach((row, index) => {
      if (index && row.totalTime !== category[index - 1].totalTime) place = index + 1;
      row.place = place;
    });
  }

  return [...rows.values()]
    .filter(row => !selectedAgeGroup || selectedAgeGroup === "Toate" || selectedAgeGroup === row.category)
    .filter(row => row.racerName.toLowerCase().includes(searchFilter.toLowerCase()))
    .sort((a, b) => runTimeComparator(a.totalTime, b.totalTime)
      || (a.racerNumber ?? Infinity) - (b.racerNumber ?? Infinity)
      || a.racerName.localeCompare(b.racerName, "ro"));
};

const ResultsTable = ({ runs, registrations, selectedAgeGroup, searchFilter }) => {
  const [sortModel, setSortModel] = useState<any>([
    { field: "totalTime", sort: "asc" },
  ]);

  const handleSortModelChange = (model) => {
    if (model.length > 1) {
      // Keep only the last sorted column
      const lastSorted = model[model.length - 1];
      setSortModel([lastSorted]);
    } else {
      setSortModel(model);
    }
  };

  const columns = [
    { field: "place", headerName: "Loc", width: 75, type: "number" as const },
    {
      field: "racerNumber",
      headerName: "Nr. concurs",
      width: 110,
    },
    {
      field: "racerName",
      headerName: "Nume",
      flex: 1,
      minWidth: 200,
      maxWidth: 300,
    },
    {
      field: "runTimeRun1",
      headerName: "Manșa 1",
      width: 165,
      renderCell: renderRunCell(1),
      sortable: true,
      sortComparator: runTimeComparator,
    },
    {
      field: "runTimeRun2",
      headerName: "Manșa 2",
      width: 165,
      renderCell: renderRunCell(2),
      sortable: true,
      sortComparator: runTimeComparator,
    },
    {
      field: "totalTime",
      headerName: "Timp total",
      sortComparator: runTimeComparator,
      width: 150,
      renderCell: renderTotalTimeCell,
    },
    { field: "category", headerName: "Categorie", width: 150, minWidth: 120 },
    {
      field: "birthYear",
      headerName: "Anul nașterii",
      width: 150,
      minWidth: 120,
    },
  ];

  const rows = processRows(runs, registrations, selectedAgeGroup, searchFilter);
  const hasBibs = registrations.some(entry => entry.racerNumber != null);
  const visibleColumns = runs.length ? columns : columns.filter(column =>
    column.field === "racerName" || column.field === "category" || (hasBibs && column.field === "racerNumber"));

  return (
    <div
      style={{
        height: 600,
        width: "100%",
        background: "rgba(255, 255, 255)",
        borderRadius: "20px",
        marginTop: "3px",
      }}
    >
      <DataGrid
        rows={rows}
        columns={visibleColumns}
        localeText={{ noRowsLabel: searchFilter || selectedAgeGroup !== "Toate"
          ? "Niciun concurent nu corespunde filtrelor." : "Nu sunt încă înscrieri la această cursă." }}
        sx={{ "& .MuiDataGrid-cell": { minWidth: 80 } }}
        disableRowSelectionOnClick
        sortModel={sortModel}
        onSortModelChange={handleSortModelChange}
      />
    </div>
  );
};

export default ResultsTable;
