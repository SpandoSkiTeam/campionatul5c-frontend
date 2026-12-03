export const baseUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:5080" : "https://api-campionatul5c.brightr.ro")
).replace(/\/+$/, "");

export const ageGroups = [
  "Toate",

  "Girls 6 and Under (2019+)",
  "Boys 6 and Under (2019+)",

  "Girls 7-8 (2017-2018)",
  "Boys 7-8 (2017-2018)",

  "Girls 9-10 (2015-2016)",
  "Boys 9-10 (2015-2016)",

  "Girls 11-12 (2013-2014)",
  "Boys 11-12 (2013-2014)",

  "Girls 13-14 (2011-2012)",
  "Boys 13-14 (2011-2012)",

  "Open Women (2010-)",
  "Open Men (2010-)",
];
