// Space weather data is published in UTC, so charts and tables show UTC rather than the browser's local time.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (value: number) => String(value).padStart(2, '0');

const parts = (time: Date | number) => {
  const date = new Date(time);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: pad(date.getUTCDate()),
    hours: pad(date.getUTCHours()),
    minutes: pad(date.getUTCMinutes()),
    seconds: pad(date.getUTCSeconds()),
  };
};

// "23:45"
export const formatUtcTime = (time: Date | number): string => {
  const { hours, minutes } = parts(time);
  return `${hours}:${minutes}`;
};

// "23:45 12/05" (month/day)
export const formatUtcTimeAndDay = (time: Date | number): string => {
  const { month, day, hours, minutes } = parts(time);
  return `${hours}:${minutes} ${pad(month + 1)}/${day}`;
};

// "Dec 05, 2026 23:45"
export const formatUtcDateTime = (time: Date | number): string => {
  const { year, month, day, hours, minutes } = parts(time);
  return `${MONTHS[month]} ${day}, ${year} ${hours}:${minutes}`;
};

// Plotly draws Date objects in local time; a zone-less string is drawn exactly as written
export const toPlotlyUtc = (time: Date | number): string => {
  const { year, month, day, hours, minutes, seconds } = parts(time);
  return `${year}-${pad(month + 1)}-${day} ${hours}:${minutes}:${seconds}`;
};
