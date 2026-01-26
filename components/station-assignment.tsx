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
  Loader2,
  Filter,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchSheetData } from "@/app/actions";

// --- Types ---
type StationName = "Senora Sheriff's Station" | "Davis Sheriff's Station";
type GuaranteeType = "none" | "senora" | "davis";

interface Personnel {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string; // Complete name from CSV
  requestedStation: StationName;
  examGrade: number;
  gradeDisplay?: string; // Original format like "34/50"
  passed?: boolean;
  classId?: string;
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
  const [isLoading, setIsLoading] = useState(false);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("all");

  const processRawData = (lines: string[]) => {
    const jsonData: Personnel[] = [];
    const foundClasses = new Set<string>();

    if (lines.length === 0) return;

    // Parse first line as headers with proper CSV handling
    const headerLine = lines[0];
    const headers: string[] = [];
    let current = "";
    let inQuotes = false;
    
    for (let i = 0; i < headerLine.length; i++) {
      const char = headerLine[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        headers.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    headers.push(current);

    // Clean headers
    const cleanHeaders = headers.map(h => h.replace(/^"|"$/g, "").trim().toLowerCase());

    // Find column indices with more specific matches
    const nameIdx = cleanHeaders.findIndex(h => h === "name:" || h === "name" || h === "applicant name" || h.includes("name:"));
    const scoreIdx = cleanHeaders.findIndex(h => h === "score" || h.includes("score"));
    const classIdx = cleanHeaders.findIndex(h => h === "class id:" || h === "class id" || h === "class" || h.includes("class id:"));
    const stationIdx = cleanHeaders.findIndex(h => h.includes("station") || h.includes("assigned"));

    // Process data rows (skip header)
    lines.slice(1).forEach((line, i) => {
      if (!line.trim()) return;

      // Better CSV parsing that handles quoted fields
      const cells: string[] = [];
      let current = "";
      let inQuotes = false;
      
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          cells.push(current);
          current = "";
        } else {
          current += char;
        }
      }
      cells.push(current);

      // Clean cells
      const cleanCells = cells.map(c => c ? c.replace(/^"|"$/g, "").trim() : "");

      let name = nameIdx >= 0 ? cleanCells[nameIdx] : "";
      let gradeDisplay = scoreIdx >= 0 ? cleanCells[scoreIdx] : "";
      let classId = classIdx >= 0 ? cleanCells[classIdx] : "";
      let stationText = stationIdx >= 0 ? cleanCells[stationIdx] : "";

      // Skip if no name
      if (!name || name.length < 2) return;

      // Parse grade
      let grade = 0;
      if (gradeDisplay) {
        const scoreMatch = gradeDisplay.match(/^(\d+)\s*\/\s*(\d+)$/);
        if (scoreMatch) {
          const num = Number(scoreMatch[1]);
          const den = Number(scoreMatch[2]);
          if (den > 0) grade = Math.round((num / den) * 100);
          else grade = num;
        } else {
          const numVal = Number(gradeDisplay);
          if (!isNaN(numVal)) {
            grade = numVal;
          }
        }
      }

      // Parse station
      let station: StationName = "Senora Sheriff's Station";
      if (stationText) {
        station = stationText.toLowerCase().includes("davis")
          ? "Davis Sheriff's Station"
          : "Senora Sheriff's Station";
      }

      // Add to found classes - only if it looks like a real class ID (not a long question)
      if (classId && classId.length > 0 && classId.length < 15) {
        foundClasses.add(classId);
      } else {
        classId = "Unknown";
      }

      // Use full name as-is, don't split
      jsonData.push({
        id: `spread-row-${i}`,
        firstName: name.trim(),
        lastName: "",
        fullName: name.trim(),
        requestedStation: station,
        examGrade: grade,
        gradeDisplay: gradeDisplay || grade.toString(),
        passed: grade >= 70,
        classId: classId || "Unknown",
      });
    });

    // Sort classes alphanumeric
    const sortedClasses = Array.from(foundClasses).sort();
    setAvailableClasses(sortedClasses);
    setPersonnel(jsonData);
    setAssignments(null);
    if (sortedClasses.length > 0) {
      setSelectedClass("all"); // Default to all
    }
  };

  const importFromJson = () => {
    try {
      const data = JSON.parse(jsonInput);
      if (!Array.isArray(data)) return alert("Data must be an array.");
      const foundClasses = new Set<string>();
      const validatedData: Personnel[] = data.map((person, index) => {
        const rawStation = String(person.requestedStation || "");
        const validatedStation: StationName = rawStation
          .toLowerCase()
          .includes("davis")
          ? "Davis Sheriff's Station"
          : "Senora Sheriff's Station";
        
        const cId = person.classId || "Unknown";
        if(cId !== "Unknown") foundClasses.add(cId);

        return {
          id: person.id || `json-id-${index}`,
          firstName: person.firstName || "Unknown",
          lastName: person.lastName || "Personnel",
          fullName: person.fullName || `${person.firstName || "Unknown"} ${person.lastName || "Personnel"}`,
          requestedStation: validatedStation,
          examGrade: isNaN(Number(person.examGrade))
            ? 0
            : Number(person.examGrade),
          gradeDisplay: person.gradeDisplay || person.examGrade?.toString() || "0",
          passed: (isNaN(Number(person.examGrade)) ? 0 : Number(person.examGrade)) >= 70,
          classId: cId,
        };
      });
      setAvailableClasses(Array.from(foundClasses).sort());
      setPersonnel(validatedData);
      setAssignments(null);
      setSelectedClass("all");
    } catch (e) {
      alert("Invalid JSON format.");
    }
  };

  const importFromSpreadsheetData = async () => {
    const input = jsonInput.trim();
    if (!input) return;

    // Check if URL
    if (input.startsWith("http")) {
      setIsLoading(true);
      const res = await fetchSheetData(input);
      setIsLoading(false);
      if (!res.success || !res.data) {
        alert(res.error || "Failed to fetch data");
        return;
      }
      const lines = res.data.split("\n");
      processRawData(lines);
    } else {
      const lines = input.split("\n");
      processRawData(lines);
    }
  };

  const assignStations = () => {
    // Filter by Class ID if selected
    const activePersonnel = personnel.filter(
      (p) => selectedClass === "all" || p.classId === selectedClass
    );

    if (!activePersonnel.length) return;
    const total = activePersonnel.length;
    const targetSenora = Math.round(total * (senoraRatio / 100));
    const targetDavis = total - targetSenora;
    const sorted = [...activePersonnel].sort((a, b) => b.examGrade - a.examGrade);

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
                {personnel.length > 0 && selectedClass !== 'all' 
                 ? personnel.filter(p => p.classId === selectedClass).length 
                 : personnel.length}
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

                {/* Class Filter */}
                {availableClasses.length > 0 && (
                  <div className="space-y-4">
                     <Label className="text-[11px] font-black uppercase opacity-60">
                      Class Filter
                    </Label>
                    <Select value={selectedClass} onValueChange={(v) => v && setSelectedClass(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Classes</SelectItem>
                        {availableClasses.map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Data Entry */}
                <div className="space-y-4 pt-4 border-t border-muted/20">
                  <Label className="text-[11px] font-black uppercase opacity-60">
                    Personnel Import
                  </Label>
                  <textarea
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    className="w-full h-44 rounded-xl border border-muted/60 bg-background/50 p-4 font-mono text-[11px] focus:ring-1 focus:ring-primary focus:outline-none transition-all resize-none"
                    placeholder="Paste spreadsheet rows (Name, Grade, Station) or Google Sheets URL..."
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={importFromSpreadsheetData}
                      disabled={isLoading}
                      className="text-[10px] font-bold uppercase tracking-tight hover:bg-primary/5 border-muted/60"
                    >
                      {isLoading ? <Loader2 className="w-3 h-3 mr-2 animate-spin"/> : <TableIcon className="w-3 h-3 mr-2 text-green-500" />}
                      {isLoading ? "Fetching..." : "Spreadsheet / URL"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={importFromJson}
                      className="text-[10px] font-bold uppercase tracking-tight hover:bg-primary/5 border-muted/60"
                    >
                      <FileJson className="w-3 h-3 mr-2 text-yellow-500" /> JSON Format
                    </Button>
                  </div>
                </div>

                <Button
                  onClick={assignStations}
                  disabled={!personnel.length}
                  className="w-full h-12 rounded-xl font-black uppercase tracking-[0.15em] shadow-lg shadow-primary/20 group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                  <Target className="w-4 h-4 mr-2 group-hover:scale-125 transition-transform" />
                  Execute Assignment
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7">
            <Card className="border-muted/40 bg-card/40 backdrop-blur-xl shadow-xl h-full flex flex-col overflow-hidden transition-all duration-500">
              <CardHeader className="border-b border-muted/20 bg-muted/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                    Assignment Manifest
                    {assignments && (
                       <Badge variant="outline" className="text-[9px] h-5 px-1.5 border-primary/30 text-primary bg-primary/5">
                        DONE
                       </Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="text-[10px] font-medium uppercase opacity-50">
                    Live Bureau Distribution {selectedClass !== 'all' && `• Class ${selectedClass}`}
                  </CardDescription>
                </div>
                {assignments && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-[10px] font-bold hover:bg-primary/10 hover:text-primary transition-colors"
                    onClick={() => {
                      const senoraList = assignments.assignments.filter(a => a.assignedStation?.includes("Senora"));
                      const davisList = assignments.assignments.filter(a => a.assignedStation?.includes("Davis"));
                      
                      const senoraText = senoraList.length > 0
                        ? `# Senora Sheriff's Station (${senoraRatio}%)\n` + 
                          senoraList.map((a, idx) => `${idx + 1}. ${a.fullName || `${a.firstName} ${a.lastName}`.trim()}`).join("\n")
                        : "";
                        
                      const davisText = davisList.length > 0
                        ? `# Davis Sheriff's Station (${100 - senoraRatio}%)\n` + 
                          davisList.map((a, idx) => `${idx + 1}. ${a.fullName || `${a.firstName} ${a.lastName}`.trim()}`).join("\n")
                        : "";
                        
                      const text = [senoraText, davisText].filter(Boolean).join("\n\n");
                      navigator.clipboard.writeText(text);
                    }}
                  >
                    <Copy className="w-3 h-3 mr-2" /> Export List
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-0 flex-1 relative bg-gradient-to-b from-transparent to-background/50">
                {assignments ? (
                  <ScrollArea className="h-[740px]">
                    <div className="p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 to-transparent flex flex-col items-center justify-center relative overflow-hidden group">
                           <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                          <span className="text-[9px] font-black uppercase opacity-40 mb-1 z-10">
                            Success Rate
                          </span>
                          <span className="text-4xl font-black tabular-nums text-primary z-10">
                            {assignments.statistics.successRate}%
                          </span>
                        </div>
                        <div className="p-4 rounded-2xl border border-muted bg-gradient-to-br from-muted/10 to-transparent flex flex-col items-center justify-center">
                          <span className="text-[9px] font-black uppercase opacity-40 mb-1">
                            Fulfilled Req
                          </span>
                          <span className="text-4xl font-black tabular-nums opacity-80">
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
                                  className="ml-auto tabular-nums font-bold text-[10px] bg-background/50 border border-white/5"
                                >
                                  {list.length} Personnel
                                </Badge>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {list.map((p, idx) => (
                                  <div 
                                    key={p.id} 
                                    className="group relative animate-in fade-in fill-mode-both"
                                    style={{ animationDelay: `${idx * 20}ms` }}
                                  >
                                    <div className="relative flex items-center justify-between p-3 rounded-xl border border-muted/60 bg-card/60 transition-all group-hover:border-primary/20 group-hover:bg-primary/5 group-hover:shadow-lg group-hover:shadow-primary/5">
                                      <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                          <p className="text-[11px] font-bold text-foreground/90 group-hover:text-primary transition-colors">
                                            {p.fullName || `${p.firstName} ${p.lastName}`.trim()}
                                          </p>
                                          {p.classId && p.classId !== "Unknown" && (
                                            <span className="text-[8px] opacity-40 uppercase font-mono tracking-wider border border-white/10 px-1 rounded bg-white/5">
                                              {p.classId}
                                            </span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <p className="text-[9px] font-mono opacity-40">
                                            Grade: {p.gradeDisplay || p.examGrade}
                                          </p>
                                          {p.passed === false && (
                                            <Badge 
                                              variant="destructive" 
                                              className="text-[7px] h-3.5 px-1 uppercase font-black bg-red-500/10 text-red-500 border-red-500/20"
                                            >
                                              Failed
                                            </Badge>
                                          )}
                                        </div>
                                      </div>
                                      <Badge
                                        variant={
                                          p.gotRequested ? "default" : "outline"
                                        }
                                        className={`text-[8px] font-black px-1.5 h-4 transition-colors ${
                                            p.gotRequested 
                                            ? "bg-green-500/80 hover:bg-green-500 text-white border-transparent shadow-[0_0_8px_rgba(34,197,94,0.3)]" 
                                            : "opacity-30 border-dashed"
                                        }`}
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
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/20 p-12 text-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/5 to-transparent">
                    <div className="relative">
                        <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse" />
                        <BarChart3 className="w-16 h-16 mb-4 relative z-10 text-primary/40" />
                    </div>
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-foreground/40">
                      Pending Generation
                    </p>
                    <p className="text-[10px] max-w-[200px] mt-2 opacity-30">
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

