"use server";

export async function fetchSheetData(url: string) {
  try {
    // 1. Validate if it looks like a Google Sheet URL
    // Pattern: https://docs.google.com/spreadsheets/d/[ID]/...
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
      return { success: false, error: "Invalid Google Sheets URL" };
    }

    const sheetId = match[1];

    // 2. Construct export URL
    // We try to keep the 'gid' if present to target a specific tab
    let extraParams = "";
    
    // Check for GID
    const gidMatch = url.match(/[#&]gid=([0-9]+)/);
    if (gidMatch) {
      extraParams += `&gid=${gidMatch[1]}`;
    }

    // Check for resourcekey (needed for some shared links)
    const resourceKeyMatch = url.match(/[?&]resourcekey=([a-zA-Z0-9-_]+)/);
    if (resourceKeyMatch) {
      extraParams += `&resourcekey=${resourceKeyMatch[1]}`;
    }

    const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${extraParams}`;

    // 3. Fetch data
    const response = await fetch(exportUrl, {
      method: "GET",
      // Important to avoid caching basic sheet responses if data changes often
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch sheet: ${response.statusText}`,
      };
    }

    const text = await response.text();
    return { success: true, data: text };
  } catch (error) {
    console.error("Sheet fetch error:", error);
    return { success: false, error: "Internal Server Error fetching sheet" };
  }
}
