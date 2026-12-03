import { Document, Font, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { type SigningSheet } from "./raceDayApi";

const styles = StyleSheet.create({
  page: { fontFamily: "RosterRoboto", fontSize: 10, paddingHorizontal: 36, paddingTop: 163, paddingBottom: 52, color: "#171717" },
  pageHeader: { position: "absolute", top: 34, left: 36, right: 36 },
  event: { fontSize: 10, marginBottom: 7 },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 7 },
  metadata: { fontSize: 10, lineHeight: 1.3 },
  group: { marginBottom: 5, marginTop: 4, fontSize: 11, fontWeight: 700 },
  tableHeader: { flexDirection: "row", backgroundColor: "#e9e9e9", alignItems: "center", fontSize: 9,
    fontWeight: 700, minHeight: 23, marginTop: 12, borderTop: "1pt solid #414141" },
  row: { flexDirection: "row", alignItems: "stretch", minHeight: 34, borderBottom: "0.5pt solid #777777" },
  bib: { width: "10%", padding: 6 },
  racer: { width: "29%", padding: 6 },
  guardian: { width: "29%", padding: 6 },
  sign: { width: "32%", padding: 6 },
  changed: { fontSize: 7, marginTop: 3 },
  footer: { position: "absolute", bottom: 28, left: 36, right: 36, flexDirection: "row",
    justifyContent: "space-between", paddingTop: 5, borderTop: "0.5pt solid #555555", fontSize: 8 },
});

const dateFormat = new Intl.DateTimeFormat("ro-RO", { dateStyle: "long", timeZone: "Europe/Bucharest" });
let fontsRegistered = false;

function SigningDocument({ model, orientation }: { model: SigningSheet; orientation: "portrait" | "landscape" }) {
  const groups = new Map<string, SigningSheet["rows"]>();
  for (const row of model.rows) {
    const group = groups.get(row.ageGroup);
    if (group) group.push(row);
    else groups.set(row.ageGroup, [row]);
  }
  const number = model.sheet.number - 1;
  const title = number > 0 ? `Listă suplimentară de semnături nr. ${number}` : "Listă pentru semnături";

  return (
    <Document title={title} author="Campionatul 5C">
      <Page size="A4" orientation={orientation} style={styles.page}>
        <View fixed style={styles.pageHeader}>
          <Text style={styles.event}>Campionatul 5C</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.metadata}>{model.raceName} · {dateFormat.format(new Date(model.raceDate))}</Text>
          <Text style={styles.metadata}>Anexă la acordul pentru participare</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.bib}>Nr.</Text>
            <Text style={styles.racer}>Concurent</Text>
            <Text style={styles.guardian}>Părinte / tutore</Text>
            <Text style={styles.sign}>Semnătură</Text>
          </View>
        </View>
        {[...groups].map(([group, rows]) => (
          <View key={group}>
            <View minPresenceAhead={42} wrap={false}>
              <Text style={styles.group}>{group}</Text>
            </View>
            {rows.map(row => (
              <View key={row.racerId} style={styles.row} wrap={false}>
                <View style={styles.bib}>
                  <Text>{row.bib}</Text>
                  {row.previousBib !== null && <Text style={styles.changed}>fost {row.previousBib}</Text>}
                </View>
                <Text style={styles.racer}>{row.racerName}</Text>
                <Text style={styles.guardian}>{row.guardianName ?? "Semnează concurentul"}</Text>
                <View style={styles.sign} />
              </View>
            ))}
          </View>
        ))}
        <View fixed style={styles.footer}>
          <Text>Referință listă {model.sheet.version.slice(0, 8).toUpperCase()}</Text>
          <Text render={({ pageNumber, totalPages }) => `Pagina ${pageNumber} din ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function downloadSigningSheet(model: SigningSheet, orientation: "portrait" | "landscape" = "portrait") {
  if (!fontsRegistered) {
    const font = (name: string) => new URL(`/fonts/${name}`, window.location.origin).href;
    Font.register({
      family: "RosterRoboto",
      fonts: [
        { src: font("Roboto-Regular.ttf"), fontWeight: 400 },
        { src: font("Roboto-Bold.ttf"), fontWeight: 700 },
      ],
    });
    fontsRegistered = true;
  }
  const blob = await pdf(<SigningDocument model={model} orientation={orientation} />).toBlob();
  const url = URL.createObjectURL(blob);
  const download = document.createElement("a");
  download.href = url;
  download.download = `semnaturi-${model.raceDate}-lista-${model.sheet.number}.pdf`;
  download.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
