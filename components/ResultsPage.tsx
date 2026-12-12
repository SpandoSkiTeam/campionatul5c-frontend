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
    <Box sx={{ display: "flex", justifyContent: "center" }}>
      {races.map((race, index) => (
        <Button
          key={index}
          onClick={(e) => onRaceSelect(e, index)}
          className="button-hover-effect"
          style={{ margin: "0px" }}
        >
          <img
            src={race.raceLogo}
            alt={race.raceName}
            style={{
              height: "72px",
              borderRadius: "8px",
              filter: selectedRace === index ? "none" : "grayscale(90%)",
            }}
          />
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
  const currentRace = 2;
  const [selectedRace, setSetSelectedRace] = useState(currentRace);
  const [displayChampionshipResults, setDisplayChampionshipResults] =
    useState(false);
  const [isReceivingLiveMessages, setIsReceivingLiveMessages] =
    useState<boolean>(false);
  const racesRef = useRef(races);

  const fetchData = useCallback(async () => {
    setIsFetchingData(true);
    try {
      const response = await axios.get(baseUrl + "/Race");
      setRaces(response.data);
    } catch (error) {
      console.error("Error fetching data:", error);
      enqueueErrorSnackbar(
        "Eroare de sistem",
        "A apărut o eroare la încărcarea datelor. Reîncărcați pagina",
      );
      // Handle the error as needed
    } finally {
      setIsFetchingData(false);
    }
  }, []);

  useEffect(() => {
    racesRef.current = races;
  }, [races]);

  useEffect(() => {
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
        console.log("SignalR connected!");
        setIsReceivingLiveMessages(true);
        enqueueSuccessSnackbar(
          "Conectat",
          "Rezultatele live sunt acum disponibile. modificarile vor apărea automat în pagină.",
        );
      })
      .catch(function (err) {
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

    return () => {
      connection.off("updated_race_runs", handleRaceRunUpdate);
      connection.off("race_roster_changed", fetchData);
    };
  }, [fetchData]);

  const handleAgeGroupChange = (event) => {
    setSelectedAgeGroup(event.target.value);
  };

  const handleRaceSelect = (event, newValue) => {
    const newUrl = `${window.location.pathname}?tab=${newValue}`;
    window.history.pushState({ path: newUrl }, "", newUrl);
    setSetSelectedRace(newValue);
  };

  const handleSearchFilterChange = (event) => {
    setSearchFilter(event.target.value);
  };


  useEffect(() => {
    // Load the API snapshot and synchronize the selected tab with the browser URL on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData(); // Initial fetch

    const query = new URLSearchParams(window.location.search);
    const initialTab = parseInt(query.get("tab") || "", 10);
    setSetSelectedRace(isNaN(initialTab) ? currentRace : initialTab);
    const handlePopState = (event) => {
      const query = new URLSearchParams(window.location.search);
      const tab = parseInt(query.get("tab") || "", 10);
      if (!isNaN(tab)) {
        setSetSelectedRace(tab);
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [fetchData]);

  const raceCategories = new Set<string>();
  for (const run of races[selectedRace]?.runs ?? []) {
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
          <Button component={Link} href="/inscriere/">Înscriere la cursă</Button>
          <Button component={Link} href="/arhiva/" startIcon={<ArchiveOutlined />}>Arhivă rezultate</Button>
        </Box>
        {!displayChampionshipResults && (
          <ImageMenu
            races={races}
            onRaceSelect={handleRaceSelect}
            selectedRace={selectedRace}
          />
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
                <TabPanel value={selectedRace} index={index} key={index}>
                  <Box
                    sx={{
                      fontSize: { xs: "0.9rem", sm: "1rem", md: "1rem" },
                      display: "flex",
                      flexDirection: "row",
                      color: "#7eb7e3",
                    }}
                  >
                    <Head>
                      <title>5C- Rezultate Curse</title>
                    </Head>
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
                  </Box>
                  <ResultsTable
                    runs={race.runs}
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
