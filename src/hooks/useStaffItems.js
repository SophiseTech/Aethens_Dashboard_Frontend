import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";
import useCan from "@hooks/useCan";
import staffItemStore from "@stores/StaffItemStore";

// Feature logic for one staff member's issued items: loading, the outstanding/all
// view, and which actions this user may take. Components only render what it returns.
function useStaffItems(staffId) {
  const { can } = useCan();
  const {
    staff,
    items,
    types,
    loading,
    submitting,
    loadTypes,
    loadForStaff,
    assign,
    update,
    markReturned,
    reopen,
    remove,
  } = useStore(staffItemStore);

  const [view, setView] = useState("outstanding");

  useEffect(() => {
    if (!staffId) return;
    loadTypes();
    loadForStaff(staffId);
  }, [staffId]);

  const visibleItems = useMemo(
    () => (view === "outstanding" ? items.filter((i) => i.status === "issued") : items),
    [items, view]
  );

  return {
    staff,
    items: visibleItems,
    types,
    loading,
    submitting,
    view,
    setView,
    canWrite: can("staff_item:write"),
    canDelete: can("staff_item:delete"),
    assign,
    update,
    markReturned,
    reopen,
    remove,
  };
}

export default useStaffItems;
