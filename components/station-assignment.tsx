"use client";

import React, { useState, useSyncExternalStore } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Target,
  BarChart3,
  Copy,
  FileJson,
  Table as TableIcon,
  ShieldCheck,
  Zap,
} from "lucide-react";

// --- Types ---
type StationName = "Senora Sheriff's Station" | "Davis Sheriff's Station";
type GuaranteeType = "none" | "senora" | "davis";

interface Personnel {
  id: string;
  firstName: string;
  lastName: string;
  requestedStation: StationName;
  examGrade: number;
  assignedStation?: StationName;
  gotRequested?: boolean;
}

interface AssignmentResult {
  assignments: Personnel[];
  statistics: {
    totalAssigned: number;
    senoraCount: number;
    davisCount: number;
    requestedFulfilled: number;
    successRate: number;
  };
}

const emptySubscribe = () => () => {};

export default function StationAssignmentTool() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [assignments, setAssignments] = useState<AssignmentResult | null>(null);
  const [senoraRatio, setSenoraRatio] = useState(50);
  const [jsonInput, setJsonInput] = useState("");
  const [guaranteedStation, setGuaranteedStation] =
    useState<GuaranteeType>("none");

  const importFromJson = () => {
    try {
      const data = JSON.parse(jsonInput);
      if (!Array.isArray(data)) return alert("Data must be an array.");
      const validatedData: Personnel[] = data.map((person, index) => {
        const rawStation = String(person.requestedStation || "");
        const validatedStation: StationName = rawStation
          .toLowerCase()
          .includes("davis")
          ? "Davis Sheriff's Station"
          : "Senora Sheriff's Station";
        return {
          id: person.id || `json-id-${index}`,
          firstName: person.firstName || "Unknown",
          lastName: person.lastName || "Personnel",
          requestedStation: validatedStation,
          examGrade: isNaN(Number(person.examGrade))
            ? 0
            : Number(person.examGrade),
        };
      });
      setPersonnel(validatedData);
      setAssignments(null);
    } catch (e) {
      alert("Invalid JSON format.");
    }
  };

  const importFromSpreadsheetData = () => {
    if (!jsonInput.trim()) return;
    const lines = jsonInput.trim().split("\n");
    const jsonData: Personnel[] = [];
    lines.forEach((line, i) => {
      const cells = line.includes("\t") ? line.split("\t") : line.split(",");
      let name = "",
        grade = 0,
        station: StationName = "Senora Sheriff's Station";

      cells.forEach((cell) => {
        const val = cell.trim();
        if (!isNaN(Number(val)) && Number(val) <= 100 && val !== "") {
          grade = Number(val);
        } else if (
          val.toLowerCase().includes("davis") ||
          val.toLowerCase().includes("senora")
        ) {
          station = val.toLowerCase().includes("davis")
            ? "Davis Sheriff's Station"
            : "Senora Sheriff's Station";
        } else if (val.length > 2) {
          name = val;
        }
      });

      if (name) {
        const [first, ...last] = name.split(" ");
        jsonData.push({
          id: `spread-row-${i}`,
          firstName: first,
          lastName: last.join(" "),
          requestedStation: station,
          examGrade: grade,
        });
      }
    });
    setPersonnel(jsonData);
    setAssignments(null);
  };

  const assignStations = () => {
    if (!personnel.length) return;
    const total = personnel.length;
    const targetSenora = Math.round(total * (senoraRatio / 100));
    const targetDavis = total - targetSenora;
    const sorted = [...personnel].sort((a, b) => b.examGrade - a.examGrade);

    let senoraAssigned = 0;
    let davisAssigned = 0;
    let fulfilled = 0;
    const resultAssignments: Personnel[] = [];

    for (const person of sorted) {
      const isReqSenora =
        person.requestedStation === "Senora Sheriff's Station";
      const currentCount = isReqSenora ? senoraAssigned : davisAssigned;
      const targetLimit = isReqSenora ? targetSenora : targetDavis;

      if (currentCount < targetLimit) {
        const isGuaranteed =
          (guaranteedStation === "senora" && isReqSenora) ||
          (guaranteedStation === "davis" && !isReqSenora);

        // Logical threshold: low grades have a chance to be 'flexed' unless guaranteed
        const denialChance = isGuaranteed
          ? 0
          : Math.max(0, (40 - person.examGrade) / 100);

        if (Math.random() >= denialChance) {
          resultAssignments.push({
            ...person,
            assignedStation: person.requestedStation,
            gotRequested: true,
          });
          isReqSenora ? senoraAssigned++ : davisAssigned++;
          fulfilled++;
          continue;
        }
      }

      resultAssignments.push({
        ...person,
        assignedStation: undefined,
        gotRequested: false,
      });
    }

    // Fill remaining spots
    resultAssignments
      .filter((p) => !p.assignedStation)
      .forEach((p) => {
        if (senoraAssigned < targetSenora) {
          p.assignedStation = "Senora Sheriff's Station";
          senoraAssigned++;
        } else {
          p.assignedStation = "Davis Sheriff's Station";
          davisAssigned++;
        }
      });

    setAssignments({
      assignments: resultAssignments,
      statistics: {
        totalAssigned: total,
        senoraCount: senoraAssigned,
        davisCount: davisAssigned,
        requestedFulfilled: fulfilled,
        successRate: Math.round((fulfilled / total) * 100),
      },
    });
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen bg-background p-4 md:p-12 selection:bg-primary/20">
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Header Section */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 p-8 md:p-12 shadow-2xl border border-white/5">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-primary/20 to-transparent z-10" />
          <div className="relative z-20 flex flex-col md:flex-row justify-between items-end gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                <ShieldCheck className="w-3 h-3" /> Training Bureau Internal
              </div>
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white">
                Station <span className="text-primary italic">Assignment</span>
              </h1>
              <p className="text-slate-400 max-w-xl text-sm md:text-base font-medium leading-relaxed">
                Algorithmic personnel distribution based on examination
                performance and station capacity ratios.
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">
                Active Personnel
              </p>
              <p className="text-3xl font-black text-white tabular-nums">
                {personnel.length}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Configuration Panel */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="border-muted/40 bg-card/40 backdrop-blur-xl shadow-xl overflow-hidden">
              <CardHeader className="border-b border-muted/20 bg-muted/10">
                <CardTitle className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary">
                  <Zap className="w-4 h-4" /> System Parameters
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-8">
                {/* Ratio Control */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-[11px] font-black uppercase opacity-60">
                      Distribution Ratio
                    </Label>
                    <div className="flex gap-2">
                      <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 text-[10px]">
                        SEN {senoraRatio}%
                      </Badge>
                      <Badge className="bg-orange-500/10 text-orange-500 border-orange-500/20 text-[10px]">
                        DVS {100 - senoraRatio}%
                      </Badge>
                    </div>
                  </div>
                  <Slider
                    value={[senoraRatio]}
                    // Change the parameter type to handle both possibilities
                    onValueChange={(v: number | readonly number[]) => {
                      if (Array.isArray(v)) {
                        setSenoraRatio(v[0]);
                      } else {
                        setSenoraRatio(v as number);
                      }
                    }}
                    max={100}
                    step={5}
                    className="py-4"
                  />
                </div>

                {/* Overrides */}
                <div className="space-y-4">
                  <Label className="text-[11px] font-black uppercase opacity-60">
                    Policy Override
                  </Label>
                  <RadioGroup
                    value={guaranteedStation}
                    onValueChange={(v: unknown) =>
                      setGuaranteedStation(v as GuaranteeType)
                    }
                    className="grid grid-cols-1 gap-2"
                  >
                    {[
                      {
                        id: "none",
                        label: "Standard (Merit-Based)",
                        desc: "Weighted by exam grades",
                      },
                      {
                        id: "senora",
                        label: "Prioritize Senora",
                        desc: "Guarantees Senora requests",
                      },
                      {
                        id: "davis",
                        label: "Prioritize Davis",
                        desc: "Guarantees Davis requests",
                      },
                    ].map((opt) => (
                      <div
                        key={opt.id}
                        className={`flex items-start space-x-3 border rounded-xl p-3 transition-all cursor-pointer hover:bg-muted/30 ${
                          guaranteedStation === opt.id
                            ? "border-primary bg-primary/5"
                            : "border-muted/60"
                        }`}
                      >
                        <RadioGroupItem
                          value={opt.id}
                          id={opt.id}
                          className="mt-1"
                        />
                        <Label
                          htmlFor={opt.id}
                          className="cursor-pointer space-y-1 flex-1"
                        >
                          <p className="text-xs font-bold">{opt.label}</p>
                          <p className="text-[10px] opacity-50">{opt.desc}</p>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                {/* Data Entry */}
                <div className="space-y-4 pt-4 border-t border-muted/20">
                  <Label className="text-[11px] font-black uppercase opacity-60">
                    Personnel Import
                  </Label>
                  <textarea
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    className="w-full h-44 rounded-xl border border-muted/60 bg-background/50 p-4 font-mono text-[11px] focus:ring-1 focus:ring-primary focus:outline-none transition-all resize-none"
                    placeholder="Paste spreadsheet rows (Name, Grade, Station) or JSON..."
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={importFromSpreadsheetData}
                      className="text-[10px] font-bold uppercase tracking-tight"
                    >
                      <TableIcon className="w-3 h-3 mr-2" /> Spreadsheet
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={importFromJson}
                      className="text-[10px] font-bold uppercase tracking-tight"
                    >
                      <FileJson className="w-3 h-3 mr-2" /> JSON Format
                    </Button>
                  </div>
                </div>

                <Button
                  onClick={assignStations}
                  disabled={!personnel.length}
                  className="w-full h-12 rounded-xl font-black uppercase tracking-[0.15em] shadow-lg shadow-primary/20 group"
                >
                  <Target className="w-4 h-4 mr-2 group-hover:scale-125 transition-transform" />
                  Execute Assignment
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7">
            <Card className="border-muted/40 bg-card/40 backdrop-blur-xl shadow-xl h-full flex flex-col overflow-hidden">
              <CardHeader className="border-b border-muted/20 bg-muted/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-black uppercase tracking-widest">
                    Assignment Manifest
                  </CardTitle>
                  <CardDescription className="text-[10px] font-medium uppercase opacity-50">
                    Live Bureau Distribution
                  </CardDescription>
                </div>
                {assignments && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-8 text-[10px] font-bold"
                    onClick={() => {
                      const text = assignments.assignments
                        .map(
                          (a) =>
                            `${a.firstName} ${a.lastName} -> ${a.assignedStation}`,
                        )
                        .join("\n");
                      navigator.clipboard.writeText(text);
                    }}
                  >
                    <Copy className="w-3 h-3 mr-2" /> Export
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-0 flex-1 relative">
                {assignments ? (
                  <ScrollArea className="h-[740px]">
                    <div className="p-6 space-y-8">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col items-center">
                          <span className="text-[9px] font-black uppercase opacity-40 mb-1">
                            Success Rate
                          </span>
                          <span className="text-3xl font-black tabular-nums">
                            {assignments.statistics.successRate}%
                          </span>
                        </div>
                        <div className="p-4 rounded-2xl border border-muted bg-muted/5 flex flex-col items-center">
                          <span className="text-[9px] font-black uppercase opacity-40 mb-1">
                            Fulfilled Req
                          </span>
                          <span className="text-3xl font-black tabular-nums">
                            {assignments.statistics.requestedFulfilled}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-10">
                        {(
                          [
                            "Senora Sheriff's Station",
                            "Davis Sheriff's Station",
                          ] as StationName[]
                        ).map((station) => {
                          const isSenora = station.includes("Senora");
                          const list = assignments.assignments.filter(
                            (a) => a.assignedStation === station,
                          );

                          return (
                            <div key={station} className="space-y-4">
                              <div
                                className={`flex items-center gap-3 pb-2 border-b-2 ${isSenora ? "border-blue-500/30" : "border-orange-500/30"}`}
                              >
                                <div
                                  className={`w-3 h-3 rounded-full ${isSenora ? "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" : "bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"}`}
                                />
                                <h3 className="text-xs font-black uppercase tracking-widest">
                                  {station}
                                </h3>
                                <Badge
                                  variant="secondary"
                                  className="ml-auto tabular-nums font-bold text-[10px]"
                                >
                                  {list.length} Personnel
                                </Badge>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {list.map((p) => (
                                  <div key={p.id} className="group relative">
                                    <div className="relative flex items-center justify-between p-3 rounded-xl border border-muted/60 bg-card/60 transition-all group-hover:border-muted-foreground/30">
                                      <div className="space-y-0.5">
                                        <p className="text-[11px] font-bold">
                                          {p.firstName} {p.lastName}
                                        </p>
                                        <p className="text-[9px] font-mono opacity-40">
                                          Grade: {p.examGrade}
                                        </p>
                                      </div>
                                      <Badge
                                        variant={
                                          p.gotRequested ? "default" : "outline"
                                        }
                                        className={`text-[8px] font-black px-1.5 h-4 ${p.gotRequested ? "bg-green-500 hover:bg-green-500" : "opacity-30"}`}
                                      >
                                        {p.gotRequested ? "MATCHED" : "FLEXED"}
                                      </Badge>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/20 p-12 text-center">
                    <BarChart3 className="w-16 h-16 mb-4 animate-pulse" />
                    <p className="text-xs font-black uppercase tracking-[0.2em]">
                      Pending Generation
                    </p>
                    <p className="text-[10px] max-w-[200px] mt-2 opacity-50">
                      Upload personnel data and execute to view distribution
                      results.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
