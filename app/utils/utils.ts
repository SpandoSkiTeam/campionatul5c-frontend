export function downloadJson(jsonData: any, filename: string): void {
  // Convert JSON data to string
  const jsonString = JSON.stringify(jsonData, null, 2);

  // Create a Blob from the JSON string
  const blob = new Blob([jsonString], { type: "application/json" });

  // Create a link element
  const link = document.createElement("a");

  // Set the download attribute with the filename
  link.download = filename;

  // Create a URL for the blob and set it as the href attribute
  link.href = window.URL.createObjectURL(blob);

  // Append the link to the document body
  document.body.appendChild(link);

  // Trigger the download by simulating a click on the link
  link.click();

  // Remove the link from the document
  document.body.removeChild(link);
}

export const calculatePoints = (position) => {
  switch (position) {
    case 1:
      return 100;
    case 2:
      return 80;
    case 3:
      return 60;
    case 4:
      return 40;
    case 5:
      return 20;
    default:
      return 10;
  }
};

export const timeStringToMilliseconds = (timeString) => {
  if (!timeString || timeString === "N/A" || timeString.trim() === "") {
    return Infinity; // To handle non-finishers
  }

  const match = /^(?:(\d+)\.)?(?:(\d+):)?(\d+):(\d{2})(?:\.(\d+))?$/.exec(timeString);
  if (!match) return Infinity;
  const [, days, hours, minutes, seconds, fraction = ""] = match;
  const secondsTotal = (((Number(days ?? 0) * 24 + Number(hours ?? 0)) * 60) + Number(minutes)) * 60 + Number(seconds);
  return secondsTotal * 1000 + Number(fraction.padEnd(3, "0").slice(0, 3));
};

export const getTotalTimeMilliseconds = (time1, time2) => {
  return timeStringToMilliseconds(time1) + timeStringToMilliseconds(time2);
};

export const getTotalTime = (time1, time2?) => {
  const totalMilliseconds = timeStringToMilliseconds(time1) + (time2 ? timeStringToMilliseconds(time2) : 0);
  // Convert total milliseconds back to the time format
  const totalSeconds = Math.floor(totalMilliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const milliseconds = totalMilliseconds % 1000;
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}.${milliseconds.toString().padStart(3, "0")}`;
};

export const mapRunStatus = (status: number) => {
  switch (status) {
    case 0:
      return { text: "Înscris", color: "gray", iconName: "assignment" };
    case 1:
      return {
        text: "În coborâre",
        color: "orange",
        iconName: "trending_down",
      };
    case 2:
      return { text: "Finalizat", color: "green", iconName: "check_circle" };
    case 3:
      return { text: "DSQ", description: "Descalificat", color: "#a12326", iconName: "cancel" };
    case 4:
      return { text: "Validat", color: "blue", iconName: "verified" };
    case 5:
      return { text: "DNF", description: "Nu a terminat", color: "purple", iconName: "pause" };
    case 6:
      return { text: "DNS", description: "Nu a luat startul", color: "#495865", iconName: "remove_circle_outline" };
    default:
      return { text: "Status Necunoscut", color: "black", iconName: "help" };
  }
};
