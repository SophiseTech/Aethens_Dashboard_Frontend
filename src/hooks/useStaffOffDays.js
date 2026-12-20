import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { useStore } from "zustand";
import staffOffDayStore, { viewKey } from "@stores/StaffOffDayStore";
import useCan from "@hooks/useCan";

export const OFF_DAYS_PER_WEEK = 2;

// Keeps only the two most recently picked days
const keepLast = (values) => values.slice(-OFF_DAYS_PER_WEEK);

const sameDays = (a = [], b = []) => {
    if (a.length !== b.length) return false;
    const sortedB = [...b].sort((x, y) => x - y);
    return [...a].sort((x, y) => x - y).every((d, i) => d === sortedB[i]);
};

/**
 * Off-day settings for one staff member and month: default days, weekly exceptions,
 * and the handlers the panel needs. Drafts are kept here until a change is saved.
 * @param {string} staffId
 */
function useStaffOffDays(staffId) {
    const { can } = useCan();
    const canManage = can("staff_off_days:manage");

    const [month, setMonth] = useState(dayjs().format("YYYY-MM"));
    const [defaultDraft, setDefaultDraft] = useState(null);
    const [weekDraft, setWeekDraft] = useState({});

    const key = staffId ? viewKey(staffId, month) : null;
    const view = useStore(staffOffDayStore, (s) => (key ? s.views[key] : undefined));
    const loading = useStore(staffOffDayStore, (s) => s.loading);
    const saving = useStore(staffOffDayStore, (s) => s.saving);
    const { fetchMonth, saveDefault, saveWeek, clearWeek } = staffOffDayStore.getState();

    useEffect(() => {
        if (staffId) fetchMonth(staffId, month);
    }, [staffId, month, fetchMonth]);

    const defaults = view?.defaultOffDays ?? [];
    const defaultValue = defaultDraft ?? defaults;

    const clearDraft = (setter, weekStart) =>
        setter((prev) => {
            const next = { ...prev };
            delete next[weekStart];
            return next;
        });

    const onDefaultChange = useCallback((picked) => setDefaultDraft(keepLast(picked)), []);

    const submitDefault = useCallback(async () => {
        const ok = await saveDefault(staffId, month, defaultValue);
        if (ok) setDefaultDraft(null);
    }, [saveDefault, staffId, month, defaultValue]);

    // Two days save the week's exception. Clearing the picker removes it.
    const onWeekChange = useCallback(
        async (week, picked) => {
            const values = keepLast(picked);
            setWeekDraft((prev) => ({ ...prev, [week.weekStart]: values }));

            if (values.length === OFF_DAYS_PER_WEEK && !sameDays(values, week.offDays)) {
                await saveWeek(staffId, month, week.weekStart, values);
            } else if (values.length === 0 && week.isException) {
                await clearWeek(staffId, month, week.weekStart);
            }
            // Drop the draft whether or not it saved, so the row shows the stored value
            clearDraft(setWeekDraft, week.weekStart);
        },
        [saveWeek, clearWeek, staffId, month]
    );

    const weekValue = (week) => weekDraft[week.weekStart] ?? week.offDays;

    return {
        canManage,
        loading,
        saving,
        month,
        setMonth,
        weeks: view?.weeks ?? [],
        defaults,
        defaultValue,
        canSubmitDefault: defaultValue.length === OFF_DAYS_PER_WEEK && !saving,
        onDefaultChange,
        submitDefault,
        showDefaultSave: defaultDraft !== null,
        onWeekChange,
        weekValue,
    };
}

export default useStaffOffDays;
