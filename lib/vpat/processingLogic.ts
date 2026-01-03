import type { ParsedChatLine, SortableChatLine } from "@/lib/types/vpat";

/**
 * Internal helper to process a single name.
 */
function removeSingleApplicant(chatlog: string, name: string): string {
  const lines = chatlog.split("\n");
  const timestampRegex = /^\[(\d{2}):(\d{2}):(\d{2})\]\s*(.*)/;

  const escapedParam = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const includesRegex = new RegExp(`${escapedParam}`, "i");

  const allParsedLines: ParsedChatLine[] = [];

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    const match = trimmedLine.match(timestampRegex);
    let timeOfDayMs = 0;
    let dedupeKey: string;

    if (match && match[1] && match[2] && match[3]) {
      const hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const seconds = parseInt(match[3], 10);
      timeOfDayMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
      dedupeKey = match[4].trim();
    } else {
      timeOfDayMs = 0;
      dedupeKey = trimmedLine;
    }

    allParsedLines.push({ fullLine: trimmedLine, timeOfDayMs, dedupeKey });
  }

  const uniqueFilteredMap = new Map<string, ParsedChatLine>();

  for (const item of allParsedLines) {
    if (!includesRegex.test(item.fullLine)) continue;

    const existingEntry = uniqueFilteredMap.get(item.dedupeKey);
    if (!existingEntry || item.timeOfDayMs < existingEntry.timeOfDayMs) {
      uniqueFilteredMap.set(item.dedupeKey, item);
    }
  }

  const finalItems = Array.from(uniqueFilteredMap.values());
  finalItems.sort((a, b) => a.timeOfDayMs - b.timeOfDayMs);

  const sortableItems: SortableChatLine[] = [];
  let lastTimeOfDayMs = -1;
  let currentDayOffset = 0;
  const dayMs = 24 * 60 * 60 * 1000;
  const baseDate = new Date("2024-01-01T00:00:00.000Z");

  for (const item of finalItems) {
    if (lastTimeOfDayMs !== -1 && item.timeOfDayMs < lastTimeOfDayMs) {
      currentDayOffset++;
    }
    const dayOffsetMs = currentDayOffset * dayMs;
    const absoluteTimestamp = new Date(
      baseDate.getTime() + item.timeOfDayMs + dayOffsetMs,
    );
    lastTimeOfDayMs = item.timeOfDayMs;

    sortableItems.push({
      fullLine: item.fullLine,
      timestamp: absoluteTimestamp,
    });
  }

  sortableItems.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  return sortableItems.map((item) => item.fullLine).join("\n");
}

/**
 * Main export: Processes the log for every name provided in a comma-separated string.
 */
export function removeApplicants(
  chatlog: string,
  searchParameter: string,
): Record<string, string> {
  const nameArray = searchParameter
    .split(",")
    .map((n) => n.trim())
    .filter((n) => n.length > 0);

  const results: Record<string, string> = {};
  for (const name of nameArray) {
    results[name] = removeSingleApplicant(chatlog, name);
  }
  return results;
}
