/**
 * Parses a 12-hour ("6:00 PM") or 24-hour ("18:00") clock string into minutes since midnight.
 */
export function parseTimeToMinutes(raw: string): number | null {
    const match = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return null;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3]?.toUpperCase();
    if (minutes < 0 || minutes > 59) return null;
    if (meridiem) {
        if (hours < 1 || hours > 12) return null;
        if (meridiem === "AM") {
            hours = hours === 12 ? 0 : hours;
        } else {
            hours = hours === 12 ? 12 : hours + 12;
        }
    } else if (hours < 0 || hours > 23) {
        return null;
    }
    return hours * 60 + minutes;
}

/**
 * Formats a 12-hour or 24-hour clock string as zero-padded 24-hour "HH:MM".
 */
export function format24HourTime(raw: string): string | null {
    const totalMinutes = parseTimeToMinutes(raw);
    if (totalMinutes === null) return null;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
