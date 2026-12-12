import fs from "node:fs";
import path from "node:path";
import { races2024 } from "../app/utils/races2024.ts";
import { races2025 } from "../app/utils/races2025.ts";
import { championshipResults2024 } from "../app/utils/championshipResults2024.ts";

const read = name => JSON.parse(fs.readFileSync(path.join(process.argv[2], name + ".json"), "utf8"));
const racers = new Map(read("Racers").filter(r => !r.IsDeleted).map(r => [r.Id, r]));
const runs = read("RaceRuns").filter(r => !r.IsDeleted);
const races2026 = read("Races").filter(r => !r.IsDeleted).map(r => ({
  raceName: r.RaceName, raceDate: r.RaceDate,
  runs: runs.filter(run => run.RaceId === r.Id && racers.has(run.RacerId)).map(run => {
    const person = racers.get(run.RacerId);
    return { racerId: run.RacerId, racerNumber: run.RacerNumber, runNumber: run.RunNumber,
      runTime: run.RunTime, status: run.Status,
      racer: { firstName: person.FirstName, lastName: person.LastName, category: person.Category } };
  }),
}));

const races = [...races2024, ...races2025, ...races2026].map(race => {
  const rows = new Map();
  for (const run of race.runs) {
    if (![2, 3, 5, 6].includes(run.status)) continue;
    const row = rows.get(run.racerId) ?? { bib: run.racerNumber,
      name: [run.racer.lastName, run.racer.firstName].map(s => s.trim()).join(" "),
      category: run.racer.category, runs: {} };
    row.runs[run.runNumber] = run.status === 2 ? run.runTime ?? "Finalizat" : ({3:"DSQ",5:"DNF",6:"DNS"})[run.status];
    rows.set(run.racerId, row);
  }
  return { name: race.raceName, date: race.raceDate.slice(0, 10), rows: [...rows.values()].sort((a,b) => a.bib-b.bib) };
});
const standings = championshipResults2024.filter(r => r.points > 0).map(r => ({
  name: r.racerName.trim(), category: r.category, points: r.points, rank: Number(r.rankInCategory),
})).sort((a,b) => a.category.localeCompare(b.category) || a.rank-b.rank);
fs.mkdirSync(new URL("../data/", import.meta.url), {recursive:true});
fs.writeFileSync(new URL("../data/archive.json", import.meta.url), JSON.stringify({races, standings}, null, 2) + "\n");
