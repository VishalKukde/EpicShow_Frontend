/** YYYY-MM-DD in the visitor's own timezone. `toISOString()` gives the UTC date, which is a day behind early in the morning in India. */
export const toLocalDateString = (date: Date = new Date()) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};
