import dayjs from "dayjs";
import _ from "lodash";
import React from "react";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import { BILL_STATUS, CANCELLED_BILL_STATUSES, GLOBAL_USER_ROLES } from "./constants";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

export const IST_TIMEZONE = "Asia/Kolkata";

export const formatDate = (date) => {
  if (!date) return "";
  return dayjs(date)
    .tz(IST_TIMEZONE)
    .format("D MMM, YYYY");
};

export const formatTime = (time) => {
  if (!time) return ""

  return dayjs(time).tz(IST_TIMEZONE).format("h:mm A")
};

export const formatDateTime = (date) => {
  if (!date) return "";
  return dayjs(date).tz(IST_TIMEZONE).format("DD MMM YYYY, hh:mm A");
};

export const toISTStartOfDayISO = (value) => (
  dayjs(value).tz(IST_TIMEZONE).startOf("day").utc().toISOString()
);

export const toISTEndOfDayISO = (value) => (
  dayjs(value).tz(IST_TIMEZONE).endOf("day").utc().toISOString()
);

export const toISTDateString = (value) => (
  dayjs(value).tz(IST_TIMEZONE).format("YYYY-MM-DD")
);

// Two-digit financial year (Apr–Mar, IST) a date falls in — e.g. 1 Oct 2026 → "27".
// Same rule as the server's InvoiceNumberService.getCurrentFY.
export const getFinancialYear = (date) => {
  const ist = dayjs(date).tz(IST_TIMEZONE);
  const endYear = ist.month() >= 3 ? ist.year() + 1 : ist.year();
  return String(endYear).slice(-2);
};

// Customer-facing invoice number, e.g. "BRK1959/27". The suffix is the bill's own
// financial year (fixed when the number was issued), never the year it's printed in.
export const getBillInvoiceLabel = (bill) => {
  const initial = bill?.center_initial || bill?.center_id?.center_initial || "";
  const financialYear = bill?.financial_year || getFinancialYear(bill?.generated_on || bill?.createdAt);
  return `${initial}${bill?.invoiceNo ?? "Draft"}/${financialYear}`;
};

// Title printed on an invoice: drafts and cancelled (voided / migration-closed) bills must
// not read as a tax invoice
export const getInvoiceTitle = (bill) => {
  if (bill?.status === BILL_STATUS.DRAFT) return "DRAFT INVOICE";
  if (CANCELLED_BILL_STATUSES.includes(bill?.status)) return "CANCELLED INVOICE";
  return "TAX INVOICE";
};

export const calculateAge = (dob) => {
  if (!dob) return null;

  const birthDate = new Date(dob);
  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
};

export const groupActivities = (activities) => {
  if (!activities) return {}

  // Get today's, yesterday's, and reference dates
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  return activities.reduce((groups, item) => {
    const assignedDate = new Date(item.assigned_date);
    const formattedDate = formatDate(assignedDate);

    if (formatDate(today) === formattedDate) {
      groups["Today"] = groups["Today"] || [];
      groups["Today"].push(item);
    } else if (formatDate(yesterday) === formattedDate) {
      groups["Yesterday"] = groups["Yesterday"] || [];
      groups["Yesterday"].push(item);
    } else {
      groups[formattedDate] = groups[formattedDate] || [];
      groups[formattedDate].push(item);
    }

    return groups;
  }, {});
}

// Builds a chronological list of course-switch points from a student's course
// history plus their current course. `courseHistories` need not be pre-sorted.
export const buildCourseSwitches = (courseHistories = [], currentCourse) => {
  const timeline = [
    ...courseHistories
      .filter((history) => history?.start_date && history?.course_name)
      .map((history) => ({ course_name: history.course_name, start_date: history.start_date })),
    ...(currentCourse?.start_date && currentCourse?.course_name ? [currentCourse] : []),
  ].sort((a, b) => new Date(a.start_date) - new Date(b.start_date))

  return timeline.slice(1).map((entry, index) => ({
    date: entry.start_date,
    fromCourse: timeline[index].course_name,
    toCourse: entry.course_name,
  }))
}

// Interleaves course-switch markers into a feed of activities sorted newest-first,
// inserting a marker right before the first (i.e. newest) activity that predates it.
export const mergeActivityFeed = (activities = [], courseSwitches = []) => {
  if (!activities.length) return []

  const items = []
  let switchIndex = courseSwitches.length - 1

  activities.forEach((activity) => {
    const activityDate = new Date(activity.createdAt)
    while (switchIndex >= 0 && activityDate < new Date(courseSwitches[switchIndex].date)) {
      items.push({ type: 'course-change', key: `course-change-${switchIndex}`, data: courseSwitches[switchIndex] })
      switchIndex--
    }
    items.push({ type: 'activity', key: activity._id, data: activity })
  })

  return items
}

export function groupByMonthName(data) {
  // Step 1: Group by "Month Year"
  const groupedData = data.reduce((groups, item) => {
    const monthName = dayjs(item.start_date).format('MMMM YYYY');
    if (!groups[monthName]) {
      groups[monthName] = [];
    }
    groups[monthName].push(item);
    return groups;
  }, {});

  // Step 2: Sort each group
  Object.values(groupedData).forEach(group => {
    group.sort((a, b) => {
      const dateComparison = dayjs(a?.start_date).unix() - dayjs(b?.start_date).unix();
      if (dateComparison !== 0) return dateComparison;
      return dayjs(a.session?.start_time).unix() - dayjs(b.session?.start_time).unix();
    });
  });

  // Step 3: Sort the groupedData by month-year key chronologically
  const sortedGroupedData = Object.fromEntries(
    Object.entries(groupedData).sort(([a], [b]) =>
      dayjs(a, 'MMMM YYYY').unix() - dayjs(b, 'MMMM YYYY').unix()
    )
  );

  return sortedGroupedData;
}


export function groupByField(data, field, initial = {}) {
  return data.reduce((groups, item) => {
    if (!groups[item[field]]) {
      groups[item[field]] = []; // Initialize group if not present
    }
    groups[item[field]].push(item); // Add the item to the respective group
    return groups;
  }, initial);
}

export const sumFromObjects = (array, field) =>
  Number(array.reduce((acc, curr) => acc + (Number(curr[field]) || 0), 0).toFixed(2));


export function getValue(obj, keys) {
  const reducedKeys = keys.reduce((acc, key) => {
    // Return undefined if the accumulator is null or undefined at any level
    return acc && acc[key] !== undefined ? acc[key] : "";
  }, obj);
  return (_.isObject(reducedKeys) && !React.isValidElement(reducedKeys)) ? "" : reducedKeys
}

export const getMonthRange = (date) => {
  // Build month boundaries from IST calendar, then convert to UTC ISO.
  const firstDay = dayjs(date).tz(IST_TIMEZONE).startOf('month').utc().toISOString();
  const lastDay = dayjs(date).tz(IST_TIMEZONE).endOf('month').utc().toISOString();
  return { firstDay, lastDay };
};

export function formatFileSize(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

export const getNextAvailableWeekdayDate = (
  weekday,
  studentSlots = [],
  reschedulingSlot,
  targetSession
) => {
  // Determine baseDate: today if reschedulingSlot.start_date <= today, else reschedulingSlot.start_date
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rescheduleDate = new Date(reschedulingSlot.start_date);
  rescheduleDate.setHours(0, 0, 0, 0);
  const baseDate = (rescheduleDate <= today) ? new Date(today) : new Date(rescheduleDate);

  // Extract hours and minutes from both times
  const [rescheduleHour, rescheduleMin] = new Date(reschedulingSlot.session.start_time)
    .toTimeString()
    .split(':')
    .map(Number);

  const [targetHour, targetMin] = new Date(targetSession.start_time)
    .toTimeString()
    .split(':')
    .map(Number);

  const maxIterations = 100;
  let offset = (weekday - baseDate.getDay() + 7) % 7;
  let iterations = 0;

  while (iterations < maxIterations) {
    const candidate = new Date(baseDate);
    candidate.setDate(baseDate.getDate() + offset);
    candidate.setHours(targetHour, targetMin, 0, 0);
    const candidateDateStr = candidate.toDateString();
    const rescheduleDateStr = baseDate.toDateString();

    const isSameDay = candidateDateStr === rescheduleDateStr;

    // 🔒 Skip if same day but target time is not strictly later than reschedule time
    if (isSameDay) {
      const targetMinutes = targetHour * 60 + targetMin;
      const rescheduleMinutes = (rescheduleDate <= today)
        ? (today.getHours() * 60 + today.getMinutes())  // use current time
        : (rescheduleHour * 60 + rescheduleMin);

      if (targetMinutes <= rescheduleMinutes) {
        offset += 7;
        iterations++;
        continue;
      }
    }

    // ❌ Skip if student already has any slot on this date
    const hasConflict = studentSlots.some(slot => {
      const slotDate = new Date(slot.start_date);
      const slotTime = new Date(slot.session.start_time);

      const combinedSlotDateTime = new Date(slotDate);
      combinedSlotDateTime.setHours(slotTime.getHours(), slotTime.getMinutes(), 0, 0);

      return combinedSlotDateTime.toISOString() === candidate.toISOString();
    });

    if (!hasConflict) {
      return candidate;
    }

    offset += 7;
    iterations++;
  }

  throw new Error("No available weekday found within 100 weeks.");
};


export const getDiscount = (discount, rate, discountType) => {
  return (discountType === "percentage" || !discountType) ? rate - (rate * (discount / 100)) : rate - discount
}
export const getDiscountRate = (discount, rate, discountType) => {
  return (discountType === "percentage" || !discountType) ? (rate * (discount / 100)) : discount
}

// html2canvas + jsPDF (~540 KB) are loaded on first use — this module is imported
// almost everywhere, so static imports would put them in the main bundle.
export const downloadPdf = async (ref, name) => {
  const input = ref.current;
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  return html2canvas(input, {
    scale: 2, // Increase scale for better quality
    useCORS: true, // Allow cross-origin images
    logging: true, // Enable logging for debugging
  }).then((canvas) => {
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4'); // A4 size PDF
    const imgWidth = 210; // A4 width in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    pdf.save(`${name}.pdf`); // Save the PDF with a filename
  });
};

export const isValidURL = (str) => {
  try {
    new URL(str);
    return true;
  } catch (e) {
    console.log(str, "is not a valid url", "\n Error:", e);
    return false;
  }
};

export const isUserActive = (user) => {
  return user?.status === "active"
}

export function formatText(raw) {
  if (!raw) return "";

  return raw
    // Add newline BEFORE each numbered bullet (1. text OR 1.text)
    .replace(/(\d+\.)/g, "\n$1 ")
    // Add newline BEFORE dash bullets (- Bullet)
    .replace(/(-\s?)/g, "\n$1")
    // Add newline AFTER period only if letter before and letter after
    .replace(/(?<=[A-Za-z])\.(?=[A-Za-z])/g, ".\n")
    .trim();
}

// ============================================
// HOLIDAY HELPER FUNCTIONS
// ============================================

/**
 * Generate a Set of holiday date strings for quick lookup
 * @param {Array} holidays - Array of holiday objects from API
 * @param {number} displayYear - Year to use for recurring holidays
 * @returns {Set<string>} - Set of date strings in 'YYYY-MM-DD' format
 */
export const generateHolidayDates = (holidays, displayYear) => {
  const dates = new Set();
  if (!holidays?.length) return dates;

  for (const holiday of holidays) {
    try {
      if (holiday.isRecurring) {
        // Recurring: MM-DD format
        const [startMonth, startDay] = holiday.startDate.split('-').map(Number);
        const [endMonth, endDay] = holiday.endDate.split('-').map(Number);

        let current = dayjs().year(displayYear).month(startMonth - 1).date(startDay);
        const end = dayjs().year(displayYear).month(endMonth - 1).date(endDay);

        while (current.isSameOrBefore(end, 'day')) {
          dates.add(current.format('YYYY-MM-DD'));
          current = current.add(1, 'day');
        }
      } else {
        // One-time: YYYY-MM-DD format
        let current = dayjs(holiday.startDate);
        const end = dayjs(holiday.endDate);

        while (current.isSameOrBefore(end, 'day')) {
          dates.add(current.format('YYYY-MM-DD'));
          current = current.add(1, 'day');
        }
      }
    } catch (e) {
      // Skip invalid entries
    }
  }
  return dates;
};

/**
 * Get holiday info for a specific date
 * @param {string} dateStr - Date string in 'YYYY-MM-DD' format
 * @param {Array} holidays - Array of holiday objects
 * @param {number} displayYear - Year to use for recurring holidays
 * @returns {Object|null} - Holiday object or null
 */
export const getHolidayInfo = (dateStr, holidays, displayYear) => {
  if (!holidays?.length || !dateStr) return null;

  const checkDate = dayjs(dateStr);

  for (const holiday of holidays) {
    try {
      let start, end;

      if (holiday.isRecurring) {
        const [startMonth, startDay] = holiday.startDate.split('-').map(Number);
        const [endMonth, endDay] = holiday.endDate.split('-').map(Number);
        start = dayjs().year(displayYear).month(startMonth - 1).date(startDay);
        end = dayjs().year(displayYear).month(endMonth - 1).date(endDay);
      } else {
        start = dayjs(holiday.startDate);
        end = dayjs(holiday.endDate);
      }

      if (checkDate.isSameOrAfter(start, 'day') && checkDate.isSameOrBefore(end, 'day')) {
        return holiday;
      }
    } catch (e) {
      // Skip invalid entries
    }
  }
  return null;
};

export function capitalize(str) {
  if (!str) return ""
  return str.charAt(0).toUpperCase() + str.slice(1)
}

// Level inputs use Select mode="tags", which yields an array (e.g. ["level3"]).
// The server stores level as a string, so unwrap it. Returns null when empty.
export const toCourseLevel = (value) => {
  const level = Array.isArray(value) ? value[0] : value
  return typeof level === "string" && level.trim() ? level.trim() : null
}

export function isGlobalUser(user) {
  return GLOBAL_USER_ROLES.includes(user.role)
}

export function getSlotColor(freeSlotPercent) {

  if (freeSlotPercent >= 50) return '#d9f7be'

  if (freeSlotPercent >= 25 && freeSlotPercent < 50) return '#fff1b8'

  return '#ffccc7'
}
// [{ centerName, count }] → "SOA-Brookefield (2), SOA-Whitefield (1)"
export const formatCenterCounts = (centers = []) =>
  centers.map((c) => `${c.centerName} (${c.count})`).join(", ");
