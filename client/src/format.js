export const SLOTS = {
  fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

// Today in the browser's own time zone, as YYYY-MM-DD.
export const todayString = () => new Intl.DateTimeFormat('en-CA').format(new Date());

// "2026-10-15" -> "15 Oct 2026"
export const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
