"use client";
// components/Form.tsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import ResultsTable from "./ResultsTable";
import {
  Box,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
  Button,
  TextField,
  IconButton,
} from "@mui/material";
import WarningIcon from "@mui/icons-material/Warning";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import RefreshIcon from "@mui/icons-material/Refresh";
import ArchiveOutlined from "@mui/icons-material/ArchiveOutlined";
import axios from "axios";
import ChampionshipResults from "./ChampionshipResults";
import { ageGroups, baseUrl } from "@/app/utils/constants";
import {
  HttpTransportType,
  HubConnectionBuilder,
  LogLevel,
} from "@microsoft/signalr";
import {
  enqueueErrorSnackbar,
  enqueueInfoSnackbar,
  enqueueSuccessSnackbar,
  enqueueWarningSnackbar,
} from "./Snackbar";
import { getTotalTime, mapRunStatus } from "@/app/utils/utils";

const TabPanel = (props) => {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          <Box>{children}</Box>
        </Box>
      )}
    </div>
  );
};

const ImageMenu = ({ races, onRaceSelect, selectedRace }) => {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap" }}>
      {races.map((race, index) => (
        <Button
          key={race.id}
          aria-pressed={selectedRace === index}
          onClick={() => onRaceSelect(index)}
          className="button-hover-effect"
          style={{ margin: "0px" }}
        >
          {race.raceLogo ? <img
            src={race.raceLogo}
            alt={race.raceName}
            style={{
              height: "72px",
              maxWidth: "100%",
              objectFit: "contain",
              borderRadius: "8px",
              filter: selectedRace === index ? "none" : "grayscale(90%)",
            }}
          /> : race.raceName}
        </Button>
      ))}
    </Box>
  );
};

const ResultsPage: React.FC = () => {
  const [isFetchingData, setIsFetchingData] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");
  const [races, setRaces] = useState<any>([]);
  const [selectedAgeGroup, setSelectedAgeGroup] = useState("");
  const router = useRouter();
  const { tab, cursa } = router.query;
  const requested = typeof cursa === "string" ? races.findIndex(race => race.id === cursa)
    : typeof tab === "string" && /^\d+$/.test(tab) ? Number(tab) : -1;
  const selectedRace = races[requested] ? requested : Math.max(0, races.findIndex(race => race.isCurrent));
  const activeRace = races[selectedRace];
  const [displayChampionshipResults, setDisplayChampionshipResults] =
    useState(false);
  const [isReceivingLiveMessages, setIsReceivingLiveMessages] =
    useState<boolean>(false);
  const racesRef = useRef(races);
  const latestRequest = useRef(0);

  const fetchData = useCallback(async () => {
    const request = ++latestRequest.current;
    setIsFetchingData(true);
    try {
      const response = await axios.get(baseUrl + "/Race");
      if (request === latestRequest.current) setRaces(response.data);
    } catch (error) {
      if (request !== latestRequest.current) return;
      console.error("Error fetching data:", error);
      enqueueErrorSnackbar(
        "Eroare de sistem",
        "A apărut o eroare la încărcarea datelor. Reîncărcați pagina",
      );
      // Handle the error as needed
    } finally {
      if (request === latestRequest.current) setIsFetchingData(false);
    }
  }, []);

  useEffect(() => {
    racesRef.current = races;
  }, [races]);

  useEffect(() => {
    let disposed = false;
    const connection = new HubConnectionBuilder()
      .withUrl(`${baseUrl}/notificationhub`, {
        skipNegotiation: true,
        transport: HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)

      .build();

    connection
      .start()
      .then(function () {
        if (disposed) return;
        console.log("SignalR connected!");
        setIsReceivingLiveMessages(true);
        enqueueSuccessSnackbar(
          "Conectat",
          "Rezultatele live sunt acum disponibile. modificarile vor apărea automat în pagină.",
        );
      })
      .catch(function (err) {
        if (disposed) return;
        setIsReceivingLiveMessages(false);
        enqueueErrorSnackbar(
          "Eroare de conectare",
          "Sistemul de rezultate live nu este disponibil. Folosiți butonul de refresh din parte dreaptă jos a paginii.",
        );
        return console.error(err.toString());
      });

    const handleRaceRunUpdate = (message) => {
      const updatedRuns = JSON.parse(message);
      let validationSnackbarMessage = "";
      const newRaces = racesRef.current.map((race) => {
        // Map through each race's runs and update them if they match the updated ones
        const updatedRaceRuns = race.runs.map((run) => {
          const updateForRun = updatedRuns.find(
            (update) =>
              update.id === run.id &&
              (update.status !== run.status || update.runTime !== run.runTime),
          );
          if (updateForRun) {
            switch (updateForRun.status) {
              case 0:
                validationSnackbarMessage = `Participantul ${
                  run.racer.lastName
                } ${run.racer.firstName} este acum ${
                  mapRunStatus(updateForRun.status).text
                }`;
                break;
              case 1:
                enqueueWarningSnackbar(
                  "Modificare de cursă",
                  `Participantul ${run.racer.lastName} ${
                    run.racer.firstName
                  } este acum ${mapRunStatus(updateForRun.status).text}`,
                );
                break;
              case 2:
                enqueueSuccessSnackbar(
                  "Modificare de cursă",
                  `Participantul ${run.racer.lastName} ${
                    run.racer.firstName
                  } este acum ${
                    mapRunStatus(updateForRun.status).text
                  } în manșa ${
                    updateForRun.runNumber
                  }${updateForRun.runTime ? ` cu timpul ${getTotalTime(updateForRun.runTime)}` : ""}`,
                );
                break;
              case 3:
                enqueueErrorSnackbar(
                  "Modificare de cursă",
                  `Participantul ${run.racer.lastName} ${
                    run.racer.firstName
                  } este acum ${mapRunStatus(updateForRun.status).text}`,
                );
                break;
              case 4:
                validationSnackbarMessage = `Participantul ${
                  run.racer.lastName
                } ${run.racer.firstName}  este acum ${
                  mapRunStatus(updateForRun.status).text
                }`;
                break;
            }
          }
          return updateForRun ? { ...run, ...updateForRun, racer: run.racer } : run;
        });
        // Return the race with its updated runs
        return { ...race, runs: updatedRaceRuns };
      });
      setRaces(newRaces);
      if (validationSnackbarMessage !== "")
        enqueueInfoSnackbar(
          "Modificare de validare",
          validationSnackbarMessage,
        );
    };

    connection.on("updated_race_runs", handleRaceRunUpdate);
    connection.on("race_roster_changed", fetchData);
    connection.onreconnected(fetchData);
    connection.onclose(() => { if (!disposed) setIsReceivingLiveMessages(false); });

    return () => {
      disposed = true;
      connection.off("updated_race_runs", handleRaceRunUpdate);
      connection.off("race_roster_changed", fetchData);
      void connection.stop();
    };
  }, [fetchData]);

  const handleAgeGroupChange = (event) => {
    setSelectedAgeGroup(event.target.value);
  };

  const handleRaceSelect = (index: number) => {
    void router.push({ pathname: "/", query: { tab: index } }, undefined, { shallow: true, scroll: false });
  };

  const handleSearchFilterChange = (event) => {
    setSearchFilter(event.target.value);
  };


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchData();
  }, [fetchData]);

  const raceCategories = new Set<string>();
  for (const registration of activeRace?.registrations ?? []) {
    if (registration.category) raceCategories.add(registration.category);
  }
  for (const run of activeRace?.runs ?? []) {
    if (run.racer?.category) raceCategories.add(run.racer.category);
  }
  const categories = displayChampionshipResults ? ageGroups : [
    "Toate", ...Array.from(raceCategories).sort((a, b) => a.localeCompare(b, "ro", { numeric: true })),
  ];
  const categoryFilter = categories.includes(selectedAgeGroup) ? selectedAgeGroup : "Toate";

  return (
    <Box sx={{ width: "100%", color: "white" }}>
      {!isReceivingLiveMessages && (
        <Box
          sx={{
            position: "fixed",
            bottom: 14,
            right: 14,
            zIndex: 1000,
            background: "white",
            borderColor: "#14204f",
            borderWidth: "1px",
            borderRadius: "8px",
            borderStyle: "solid",
          }}
        >
          <IconButton
            onClick={fetchData}
            sx={{
              animation: isFetchingData ? "spin 1s linear infinite" : "none",
            }}
          >
            <RefreshIcon
              style={{
                borderColor: "#14204f",
                color: "#14204f",
              }}
            />
          </IconButton>
        </Box>
      )}

      <Paper
        sx={{
          backgroundColor: "rgba(255,255,255)",
          width: { xs: "100%", sm: "90%", md: "85%" },
          margin: "auto",
          marginTop: "16px",
          marginBottom: "16px",
          borderRadius: "16px",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            textAlign: "center",
            fontSize: { xs: "2.5rem", sm: "2rem", md: "3rem" },
            marginTop: "24px",
            fontFamily: "Clab-Black",
            color: "#14204f",
          }}
        >
          Campionatul 5C
        </Box>
        <Box sx={{ textAlign: "center", mb: 2 }}>
          <Button component={Link} href={activeRace && (tab !== undefined || cursa !== undefined)
            ? `/inscriere/?cursa=${activeRace.id}` : "/inscriere/"}>Înscriere la cursă</Button>
          <Button component={Link} href="/arhiva/" startIcon={<ArchiveOutlined />}>Arhivă rezultate</Button>
        </Box>
        {!displayChampionshipResults && (
          <ImageMenu
            races={races}
            onRaceSelect={handleRaceSelect}
            selectedRace={selectedRace}
          />
        )}
        {activeRace && !displayChampionshipResults && (
          <Box component="h1" sx={{ textAlign: "center", fontSize: "1.2rem", mx: 2, mb: 3, color: "#14204f" }}>
            {activeRace.raceName} · {new Date(activeRace.raceDate.slice(0, 10)).toLocaleDateString("ro-RO", {
              dateStyle: "long", timeZone: "Europe/Bucharest",
            })}
          </Box>
        )}
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
          }}
        >
          {/* TO BE ACTIVATED WHEN USED IN THE CONTEXT OF A CHAMPIONSHIP
          <Button
            onClick={() => setDisplayChampionshipResults((prev) => !prev)}
          >
            {displayChampionshipResults
              ? "Rezultate curse"
              : "Rezultate campionat"}
          </Button> */}
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: "center",
            gap: 2, // Adjust the gap as needed
            mb: 2,
            width: "95%",
            margin: "auto",
          }}
        >
          <FormControl sx={{ width: "100%", maxWidth: "400px" }}>
            <InputLabel id="results-category">Categoria</InputLabel>
            <Select
              labelId="results-category"
              value={categoryFilter}
              label="Categoria"
              onChange={handleAgeGroupChange}
            >
              {categories.map((ageGroup, index) => (
                <MenuItem key={index} value={ageGroup}>
                  {ageGroup}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            sx={{ width: "100%", maxWidth: "400px" }}
            label="Caută după nume"
            variant="outlined"
            value={searchFilter}
            onChange={handleSearchFilterChange}
          />
        </Box>

        <Box>
          {displayChampionshipResults ? (
            <ChampionshipResults
              selectedAgeGroup={categoryFilter}
              searchFilter={searchFilter.toLowerCase()}
            />
          ) : (
            <Box>
              {races.map((race: any, index) => (
                <TabPanel value={selectedRace} index={index} key={race.id}>
                  <Head>
                    <title>5C - Rezultate curse</title>
                  </Head>
                  {race.runs.length === 0 ? (
                    <Box component="h2" sx={{ color: "#14204f", fontSize: "1rem", mt: 0 }}>
                      Concurenți înscriși ({race.registrations?.length ?? 0})
                    </Box>
                  ) : <Box
                    sx={{
                      fontSize: { xs: "0.9rem", sm: "1rem", md: "1rem" },
                      display: "flex",
                      flexDirection: "row",
                      color: "#7eb7e3",
                    }}
                  >
                    <WarningIcon
                      sx={{
                        fontSize: { xs: "1.2rem", sm: "1.3rem", md: "1.3rem" },
                      }}
                    />
                    <Box
                      style={{
                        marginBottom: "3px",
                        fontFamily: "arial",
                      }}
                    >
                      Rezultatele afișate în timpul cursei sunt neoficiale.
                    </Box>
                  </Box>}
                  <ResultsTable
                    runs={race.runs}
                    registrations={race.registrations ?? []}
                    selectedAgeGroup={categoryFilter}
                    searchFilter={searchFilter}
                  />
                </TabPanel>
              ))}
            </Box>
          )}
        </Box>

        <Box
          sx={{
            textAlign: "center",
            fontSize: "0.7rem",
            fontFamily: "arial",
            marginTop: "24px",
            marginBottom: "8px",
            color: "gray", // Set the color to light gray
          }}
        >
          Developed by{" "}
          <a
            href="https://www.linkedin.com/in/andrei-tudorica-661a22b9/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "inherit" }}
          >
            Andrei Tudorică
          </a>{" "}
          and{" "}
          <a
            href="https://www.linkedin.com/in/radu-matei-birle/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "inherit" }}
          >
            Radu Matei Bîrle.
          </a>
          Designed by{" "}
          <a
            href="https://www.linkedin.com/in/andrei-stetcu-44340588/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "inherit" }} // Inherit the color from parent
          >
            Andrei Ștețcu
          </a>
          .
        </Box>
      </Paper>
    </Box>
  );
};

export default ResultsPage;
