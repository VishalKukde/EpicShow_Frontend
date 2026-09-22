/**
 * A gaming event stops being bookable once its date has passed. Shared by the
 * gaming listing, the card and the event page so the rule stays in one place.
 */
export const isEventCompleted = (startDateTime?: string) => {
  if (!startDateTime) return false;
  const eventTime = new Date(startDateTime).getTime();
  if (Number.isNaN(eventTime)) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return eventTime < startOfToday;
};

export const EVENT_COMPLETED_MESSAGE =
  "This event has already taken place. Booking is closed.";
