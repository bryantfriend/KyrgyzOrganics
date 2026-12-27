// datetime-local fields use the administrator's device timezone, not UTC.
export function toLocalDateTime(value) {
  const date = value?.toDate ? value.toDate() : new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return '';
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function getCampaignSchedule({ start, end, active }, now = new Date()) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const errors = {};
  if (!start || !Number.isFinite(startDate.getTime())) errors.start = 'Enter a complete start date and time.';
  if (!end || !Number.isFinite(endDate.getTime())) errors.end = 'Enter a complete end date and time.';
  if (!errors.start && !errors.end && endDate <= startDate) errors.end = 'End date must be later than start date.';
  if (Object.keys(errors).length) return { errors, state: 'invalid', title: 'Check campaign dates', message: Object.values(errors).join(' ') };
  const format = date => new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
  if (endDate < now) return { errors, state: 'ended', title: 'Ended — campaign will not appear', message: `The end date (${format(endDate)}) is in the past. Check the day, month and year, or choose a later end date.${active ? '' : ' Campaign is also disabled.'}` };
  if (!active) return { errors, state: 'disabled', title: 'Disabled — campaign will not appear', message: 'Enable the campaign and save to make it available during the dates below.' };
  if (startDate > now) return { errors, state: 'scheduled', title: 'Scheduled — not visible yet', message: `The campaign will appear on ${format(startDate)} and end on ${format(endDate)}. If it should appear now, check the start date and year.` };
  return { errors, state: 'live', title: 'Within the live date window', message: `These dates allow the campaign to appear now, until ${format(endDate)}. Save to apply any changes.` };
}
