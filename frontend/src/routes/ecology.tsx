import { createFileRoute } from "@tanstack/react-router";
import { Radio } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ObservatoryShell } from "@/components/observatory-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useObservatory } from "@/context/observatory-context";
import { DIURNAL_ACTIVITY, HABITAT_ZONES } from "@/data/wildlife-data";

export const Route = createFileRoute("/ecology")({
  head: () => ({
    meta: [{ title: "Ecological Insights — WildSense Observatory" }],
  }),
  component: EcologicalInsightsPage,
});

function EcologicalInsightsPage() {
  const { observations, stations, habitatCounts } = useObservatory();

  const speciesSummary = Array.from(
    observations.reduce((map, obs) => {
      const key = obs.speciesCommon;
      const prev = map.get(key) ?? {
        common: obs.speciesCommon,
        scientific: obs.speciesScientific,
        taxon: obs.taxon,
        conservation: obs.conservationStatus,
        count: 0,
      };
      prev.count += 1;
      map.set(key, prev);
      return map;
    }, new Map<string, { common: string; scientific: string; taxon: string; conservation: string; count: number }>()),
  )
    .map(([, v]) => v)
    .sort((a, b) => b.count - a.count);

  return (
    <ObservatoryShell
      title="Ecological Insights & Station Telemetry"
      subtitle="Diurnal activity patterns, habitat biodiversity & sensor grid health"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Diurnal Activity Profile (24h)</CardTitle>
            <CardDescription>
              Detection frequency by taxonomic group across hours of the day
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DIURNAL_ACTIVITY}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="mammals" name="Mammals" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="birds" name="Birds" stackId="a" fill="var(--chart-2)" />
                <Bar dataKey="amphibians" name="Amphibians" stackId="a" fill="var(--chart-3)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Species Richness</CardTitle>
            <CardDescription>Most frequently detected taxa</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {speciesSummary.slice(0, 7).map((sp) => (
              <div
                key={sp.common}
                className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{sp.common}</div>
                  <div className="truncate text-[11px] italic text-muted-foreground">
                    {sp.scientific}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {sp.conservation}
                  </Badge>
                  <span className="font-mono text-xs font-bold tabular-nums">{sp.count}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Habitat Summary Strip */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {HABITAT_ZONES.map((zone) => (
          <Card key={zone}>
            <CardContent className="p-4">
              <div className="text-xs font-medium text-muted-foreground">{zone}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {habitatCounts[zone] ?? 0}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">logged events</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Field Station Telemetry */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Radio className="h-4 w-4 text-vision" />
            Field Station Network
          </CardTitle>
          <CardDescription>Live battery, modality, and sync status across nodes</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Station</TableHead>
                <TableHead>Habitat</TableHead>
                <TableHead>Modalities</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Battery</TableHead>
                <TableHead className="text-right">24h Detections</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stations.map((stn) => (
                <TableRow key={stn.id}>
                  <TableCell className="font-medium">
                    <div>{stn.name}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{stn.id}</div>
                  </TableCell>
                  <TableCell>{stn.habitat}</TableCell>
                  <TableCell className="capitalize">{stn.modalities}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        stn.status === "online"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      }
                    >
                      {stn.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {stn.batteryPct}%
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {stn.observations24h}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </ObservatoryShell>
  );
}
