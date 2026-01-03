export interface ParsedChatLine {
  fullLine: string;
  timeOfDayMs: number;
  dedupeKey: string;
}

export interface SortableChatLine {
  fullLine: string;
  timestamp: Date;
}
