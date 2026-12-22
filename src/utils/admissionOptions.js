export const FIXED_CENTER_NAME = 'NIICT Computer Institute Janghai';

export const RELIGION_OPTIONS = [
  'Hindu',
  'Muslim',
  'Sikh',
  'Christian',
  'Buddhist',
  'Jain',
  'Other'
];

export const QUALIFICATION_OPTIONS = [
  '8th Pass',
  '10th (High School)',
  '12th (Intermediate)',
  'ITI / Diploma',
  'B.A.',
  'B.Sc.',
  'B.Com.',
  'BCA',
  'B.Tech',
  'M.A. / M.Sc. / M.Com.',
  'Graduate',
  'Post Graduate',
  'Other'
];

export const BATCH_TIMING_OPTIONS = [
  '07:00 AM - 08:00 AM',
  '08:00 AM - 09:00 AM',
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '01:00 PM - 02:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
  '05:00 PM - 06:00 PM'
];

export const buildDropdownOptions = (baseList, currentVal) => {
  const clean = String(currentVal || '').trim();
  if (clean && !baseList.includes(clean)) {
    return [clean, ...baseList];
  }
  return baseList;
};
