/**
 * Student Birthday Detection & Party Tracker Utilities for NIICT Admin
 * Timezone-safe YYYY-MM-DD month/day matching + localStorage Wish/Party tracker.
 */

const extractMonthDayYear = (dobValue) => {
  if (!dobValue) return null;
  if (typeof dobValue === 'string') {
    const isoMatch = dobValue.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return {
        year: Number(isoMatch[1]),
        month: Number(isoMatch[2]),
        day: Number(isoMatch[3])
      };
    }
  }
  const d = new Date(dobValue);
  if (Number.isNaN(d.getTime())) return null;
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate()
  };
};

export const normalizeBirthdayRecord = (stu = {}) => {
  const dobRaw = stu.dateOfBirth || stu.dob;
  const parsed = extractMonthDayYear(dobRaw);
  if (!parsed) return null;

  const phoneClean = String(stu.phone || stu.contactNo || stu.mobile || '')
    .replace(/\D/g, '')
    .slice(-10);

  return {
    id: String(stu._id || stu.rollNumber || phoneClean || stu.studentName || stu.name || ''),
    name: stu.studentName || stu.name || stu.candidateName || 'Student',
    rollNumber: stu.rollNumber || stu.studentId || '',
    course: stu.shortCode || stu.courseName || stu.course || '',
    phone: phoneClean,
    photo: stu.photo || stu.image || '',
    dob: parsed
  };
};

export const isBirthdayToday = (dobValue, referenceDate = new Date()) => {
  const parsed = extractMonthDayYear(dobValue);
  if (!parsed) return false;
  return parsed.month === referenceDate.getMonth() + 1 && parsed.day === referenceDate.getDate();
};

export const getBirthdayBreakdown = (lists = [], upcomingDays = 7, referenceDate = new Date()) => {
  const todayMonth = referenceDate.getMonth() + 1;
  const todayDay = referenceDate.getDate();
  const currentYear = referenceDate.getFullYear();
  const todayStart = new Date(currentYear, referenceDate.getMonth(), todayDay);

  const seen = new Set();
  const todayList = [];
  const upcomingList = [];

  lists.flat().forEach((raw) => {
    if (!raw) return;
    const item = normalizeBirthdayRecord(raw);
    if (!item || !item.id) return;

    const dedupeKey = item.rollNumber
      ? `roll:${item.rollNumber.toUpperCase()}`
      : item.phone
        ? `phone:${item.phone}`
        : `name:${item.name.toLowerCase()}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    const age = item.dob.year > 1940 && item.dob.year <= currentYear ? currentYear - item.dob.year : null;

    if (item.dob.month === todayMonth && item.dob.day === todayDay) {
      todayList.push({ ...item, age, daysUntil: 0 });
      return;
    }

    if (upcomingDays > 0) {
      let nextBday = new Date(currentYear, item.dob.month - 1, item.dob.day);
      if (nextBday < todayStart) {
        nextBday = new Date(currentYear + 1, item.dob.month - 1, item.dob.day);
      }
      const diffDays = Math.round((nextBday - todayStart) / 86400000);
      if (diffDays >= 1 && diffDays <= upcomingDays) {
        upcomingList.push({
          ...item,
          age: nextBday.getFullYear() - item.dob.year,
          daysUntil: diffDays,
          labelDate: nextBday.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
        });
      }
    }
  });

  upcomingList.sort((a, b) => a.daysUntil - b.daysUntil);
  return { todayBirthdays: todayList, upcomingBirthdays: upcomingList };
};

const getTrackerKey = (date = new Date()) => `niict_bday_party_${date.getFullYear()}`;

export const loadBirthdayTracker = () => {
  try {
    return JSON.parse(localStorage.getItem(getTrackerKey()) || '{}');
  } catch {
    return {};
  }
};

export const saveBirthdayTracker = (data) => {
  try {
    localStorage.setItem(getTrackerKey(), JSON.stringify(data));
  } catch {
    // ignore storage quota failure
  }
};

export const buildBirthdayWhatsAppUrl = (student = {}) => {
  const firstName = (student.name || 'Student').trim();
  const msg = [
    `🎉🎂 *Happy Birthday ${firstName}!* 🎂🎉`,
    '',
    `NIICT Computer Institute Janghai *(Ramesh Sir एवं पूरी NIICT टीम)* की तरफ से आपको जन्मदिन की हार्दिक शुभकामनाएँ! 🌟`,
    `ईश्वर आपको हमेशा स्वस्थ, खुश और सफल रखें।`,
    '',
    `🥳 आज कोचिंग में बर्थडे पार्टी तो बनती है! 🍕🍫`,
    `— Ramesh Sir, NIICT Janghai`
  ].join('\n');

  if (student.phone && student.phone.length === 10) {
    return `https://wa.me/91${student.phone}?text=${encodeURIComponent(msg)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
};
