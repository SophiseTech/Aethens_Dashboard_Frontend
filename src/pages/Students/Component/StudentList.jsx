import { useEffect, useMemo, useState, useRef } from "react";
import { Badge, Button, Modal, Segmented, Select, Table, Tag, Flex, Empty } from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import studentStore from "@stores/StudentStore";
import userStore from "@stores/UserStore";
import { ROLES } from "@utils/constants";
import { isGlobalUser } from "@utils/helper";
import UserDetailsDrawer from "@components/UserDetailsDrawer";
import courseService from "@/services/Course";
import { useStore } from "zustand";
import centersStore from "@stores/CentersStore";
import facultyAssignmentStore from "@stores/FacultyAssignmentStore";
import Chip from '@components/Chips/Chip';
import RegularityTag from "./RegularityTag";
import FacultyStudentCounts from "./FacultyStudentCounts";

function StudentList() {
  const {
    students,
    loading,
    getStudentsByCenter,
    total,
    searchResults,
    searchQuery,
    searchTotal,
    search,
    getCurrentSessionAttendees,
    currentSessionAttendees,
    getTodaysSessionAttendees,
    todaysSessionAttendees,
  } = studentStore();

  const { user } = userStore();

  const nav = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const { selectedCenter } = useStore(centersStore);
  const {
    facultyCandidates,
    getStudentAssignment,
    reassignStudent,
    submitLoading: assignSubmitLoading,
    loading: assignLoading,
  } = useStore(facultyAssignmentStore);

  // Get initial view and page from query parameters
  const initialView = queryParams.get("view") || "Current Students";
  const initialPage = parseInt(queryParams.get("page")) || 1;

  // const [visitedPages, setVisitedPages] = useState(new Set());
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedView, setSelectedView] = useState(initialView);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [statusFilter, setStatusFilter] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const { setActiveStudent } = studentStore();
  const [assignModalStudent, setAssignModalStudent] = useState(null);
  // Per-view total counts (separate so they don't overwrite each other)
  const [viewTotals, setViewTotals] = useState({});


  // Temporary filter states (before Apply is clicked)
  const [tempFromBranch, setTempFromBranch] = useState(null);
  const [tempToBranch, setTempToBranch] = useState(null);

  // Applied filter states (after Apply is clicked)
  const [fromBranch, setFromBranch] = useState(null);
  const [toBranch, setToBranch] = useState(null);

  const [allCenters, setAllCenters] = useState([]);

  // Ref to prevent concurrent fetches
  const isFetchingRef = useRef(false);

  useEffect(() => {
    fetchStudents();
    console.log(students);
  }, [selectedView, currentPage, searchQuery, selectedCourses, statusFilter, fromBranch, toBranch, selectedCenter]);

  useEffect(() => {
    if (selectedCenter === tempFromBranch || selectedCenter === tempToBranch) {
      setTempFromBranch(null)
      setTempToBranch(null)
      setFromBranch(null)
      setToBranch(null)
    }
  }, [selectedCenter])


  useEffect(() => {
    // Fetch all courses for filter dropdown
    const fetchCourses = async () => {
      try {
        const response = await courseService.getCourses({}, 0, 100);
        if (response?.courses) {
          setAllCourses(response.courses);
        }
      } catch (error) {
        console.error("Error fetching courses:", error);
      }
    };
    fetchCourses();
  }, []);

  useEffect(() => {
    // Fetch all centers for migration filter dropdown
    const fetchCenters = async () => {
      try {
        const centersService = await import('@/services/Centers');
        const response = await centersService.default.getCenters({}, 0, 100);
        if (response?.centers) {
          setAllCenters(response.centers);
        }
      } catch (error) {
        console.error("Error fetching centers:", error);
      }
    };
    fetchCenters();
  }, []);

  const fetchStudents = () => {
    // Prevent concurrent fetches
    if (isFetchingRef.current) {
      console.log("⏭️ Skipping fetch - already in progress");
      return;
    }

    isFetchingRef.current = true;
    console.log("🔄 Starting fetch");

    try {
      // Determine toBranch based on role
      // Admin: use selected toBranch
      // Manager: use their center_id when fromBranch is set
      const toBranchParam = (user?.role === ROLES.ADMIN || user?.role === ROLES.OPERATIONS_MANAGER || user?.role === ROLES.ACADEMIC_MANAGER)
        ? (toBranch || null)
        : (fromBranch ? user?.center_id : null);

      if (selectedView === "All Students") {
        const query = { role: ROLES.STUDENT, center_id: selectedCenter };
        if (statusFilter) {
          query.status = statusFilter;
        }
        if (searchQuery) {
          search(
            10,
            { searchQuery, query, page: currentPage },
            currentPage
          );
        } else {
          getStudentsByCenter(10, currentPage, statusFilter, selectedCourses, fromBranch, toBranchParam, true);
        }
      } else if (selectedView === "Active Students") {
        if (searchQuery) {
          search(
            10,
            { searchQuery, query: { role: ROLES.STUDENT, status: "active", center_id: selectedCenter }, page: currentPage },
            currentPage
          );
        } else {
          getStudentsByCenter(10, currentPage, "active", selectedCourses, fromBranch, toBranchParam, true);
        }
      } else if (selectedView === "Todays Students") {
        getTodaysSessionAttendees(user, selectedCenter);
      } else {
        getCurrentSessionAttendees();
      }
    } finally {
      // Reset the flag after a short delay to allow the API call to complete
      setTimeout(() => {
        isFetchingRef.current = false;
        console.log("✅ Fetch completed");
      }, 100);
    }
  };

  const handleNameClick = (record) => {
    setSelectedUser(record?.student || record);
    setActiveStudent(record)
    setDrawerVisible(true);
  };

  const handleSegmentChange = (view) => {
    setSelectedView(view);
    setSelectedCourses([]); // Clear course filter when view changes
    setStatusFilter(null); // Clear status filter when view changes
    setFromBranch(null); // Clear applied migration filters
    setToBranch(null); // Clear applied migration filters (for admin)
    setTempFromBranch(null); // Clear temporary migration filters
    setTempToBranch(null); // Clear temporary migration filters (for admin)
    setCurrentPage(1); // Reset to page 1
    updateURL(view, 1); // Update URL with new view and reset page to 1
  };

  const handleApplyFilters = () => {
    // Apply the temporary filter values
    setFromBranch(tempFromBranch);
    setToBranch(tempToBranch);
    setCurrentPage(1); // Reset to page 1
    updateURL(selectedView, 1); // Reset to page 1 when applying filters
  };

  const handleClearFilters = () => {
    // Clear both temporary and applied filters
    setTempFromBranch(null);
    setTempToBranch(null);
    setFromBranch(null);
    setToBranch(null);
    setCurrentPage(1); // Reset to page 1
    updateURL(selectedView, 1); // Reset to page 1
  };

  const handlePageChange = (page) => {
    setCurrentPage(page); // Update state
    updateURL(selectedView, page); // Update URL
    // No need to call loadMore here - the useEffect will trigger the fetch
  };

  const updateURL = (view, page) => {
    // Update the query parameters without adding to history
    nav(`?view=${view}&page=${page}`, { replace: true });
  };

  const courseFilters = useMemo(() => {
    return allCourses
      .map((course) => ({
        text: course.course_name,
        value: course._id,
      }))
      .sort((a, b) => a.text.localeCompare(b.text)); // Sort alphabetically by course name
  }, [allCourses]);

  const studentsToDisplay = useMemo(() => {
    let data = [];

    if (selectedView === "Current Students") {
      data = currentSessionAttendees;
    } else {
      data = searchQuery ? searchResults : students;
    }

    if (selectedView === "Todays Students") {
      return todaysSessionAttendees;
    }

    // Apply migration filters client-side for Current Students view
    // (For other views, filtering happens on backend)
    if (selectedView === "Current Students" && (fromBranch || toBranch)) {
      data = data.filter((student) => {
        const migrated = student?.details_id?.migrated;
        if (!migrated) return false;

        // Check top-level migration fields (latest migration)
        const matchesFromBranch = fromBranch ? migrated.fromBranchId === fromBranch : true;
        // For admin: check against selected toBranch, for manager: check against their center_id
        const matchesToBranch = user?.role === ROLES.ADMIN
          ? (toBranch ? migrated.toBranchId === toBranch : true)
          : (user?.center_id ? migrated.toBranchId === user.center_id : true);
        return matchesFromBranch && matchesToBranch;
      });
    }

    // Order by assigned faculty name (unassigned students last)
    if (selectedView === "Current Students") {
      data = [...data].sort((a, b) => {
        if (!a.facultyName && b.facultyName) return 1;
        if (a.facultyName && !b.facultyName) return -1;
        return (
          (a.facultyName || "").localeCompare(b.facultyName || "") ||
          (a.username || "").localeCompare(b.username || "")
        );
      });
    }

    return data;
  }, [
    students,
    searchResults,
    searchQuery,
    currentSessionAttendees,
    selectedView,
    fromBranch,
    toBranch,
    user?.center_id,
    todaysSessionAttendees,
  ]);

  // Faculty -> assigned student count, for the Current Students summary cards
  const facultySummary = useMemo(() => {
    if (selectedView !== "Current Students") return [];

    const counts = new Map();
    studentsToDisplay.forEach((student) => {
      const name = student.facultyName || "Unassigned";
      counts.set(name, (counts.get(name) || 0) + 1);
    });

    return Array.from(counts, ([facultyName, count]) => ({ facultyName, count })).sort((a, b) => {
      if (a.facultyName === "Unassigned") return 1;
      if (b.facultyName === "Unassigned") return -1;
      return a.facultyName.localeCompare(b.facultyName);
    });
  }, [studentsToDisplay, selectedView]);

  console.log("search query: ", searchQuery, searchResults, currentPage);

  const canAssignFaculty = [
    ROLES.ADMIN,
    ROLES.MANAGER,
    ROLES.OPERATIONS_MANAGER,
    ROLES.ACADEMIC_MANAGER,
  ].includes(user?.role);

  const handleOpenAssignModal = async (record, e) => {
    e.stopPropagation();
    setAssignModalStudent(record);
    const centerId =
      record?.center_id?._id ||
      record?.center_id ||
      (selectedCenter !== "all" ? selectedCenter : null) ||
      user?.center_id ||
      null;
    await getStudentAssignment(record._id, centerId);
  };

  const handleAssign = async (facultyId) => {
    if (!assignModalStudent) return;
    const centerId =
      assignModalStudent?.center_id?._id ||
      assignModalStudent?.center_id ||
      (selectedCenter !== "all" ? selectedCenter : null) ||
      user?.center_id ||
      null;
    const slotId = assignModalStudent?.slotId || null;
    const response = await reassignStudent(assignModalStudent._id, facultyId, slotId, centerId);
    if (response) {
      setAssignModalStudent(null);
      await getCurrentSessionAttendees(selectedCenter);
    }
  };

  const columns = [
    {
      title: "Adm No",
      dataIndex: ["details_id", "admissionNumber"],
    },
    {
      title: "Name",
      dataIndex: "username",
      key: "username",
      render: (name, record) => {
        const isMigrated = record?.details_id?.migrated?.fromBranchId;
        const isCurrentView = selectedView === "Current Students";
        const ringStyle = isCurrentView && record.isPresent !== undefined
          ? {
            outline: `3px solid ${record.isPresent ? "#52c41a" : "#ff4d4f"}`,
            outlineOffset: "2px",
          }
          : {};
        return (
          <div
            className="flex gap-3 items-center"
            onClick={() => handleNameClick(record)}
            style={{ cursor: "pointer" }}
          >
            <img
              className="w-8 rounded-full border aspect-square 2xl:w-10 border-border"
              style={ringStyle}
              src={record?.profile_img || '/images/default.jpg'}
              alt="Profile"
            />
            <p className="max-2xl:text-xs">{name}</p>
            {isMigrated && (
              <Tag color="blue" className="ml-1 text-xs">
                Transferred
              </Tag>
            )}
            {record?.details_id?.isReferral && (
              <Tag color="purple" className="ml-1 text-xs">
                Referral
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: "ID Card No",
      dataIndex: ["details_id", "idCardNumber"],
      render: (value) => value || <Tag color="warning">Unassigned</Tag>,
    },
    {
      title: "Course",
      dataIndex: ["details_id", "course", "course_name"],
      key: "course_name",
      filters: selectedView === "All Students" || selectedView === "Active Students" ? courseFilters : undefined,
      filteredValue: selectedView === "All Students" || selectedView === "Active Students"
        ? (selectedCourses.length > 0 ? selectedCourses : null)
        : null,
      render: (courseName, record) => {
        const isCompleted = record?.isCourseCompleted || record?.enrollmentStatus === "completed";
        return (
          <div className="flex items-center gap-2">
            <span>{courseName || "—"}</span>
            {isCompleted && <Tag color="green">Completed</Tag>}
          </div>
        );
      },
    },
    // Global users see students across centers, so show which center each belongs to
    ...(isGlobalUser(user) ? [{
      title: "Center",
      dataIndex: "center_name",
      key: "center_name",
      render: (centerName) => centerName || "—",
    }] : []),
    // {
    //   title: "Email",
    //   dataIndex: "email",
    // },
    {
      title: "Type",
      dataIndex: "slotType",
    },
    {
      title: "Enrollment Date",
      dataIndex: ["details_id", "enrollment_date"],
      render: (date) => {
        return date ? <p>{new Date(date).toDateString()}</p> : <p>-</p>;
      },
    },
    {
      title: "Attendance",
      dataIndex: "sessions_attended",
      render: (attendedCount, record) => {
        const totalSessions = record?.details_id?.course?.total_session || 0;
        const attended = record?.regularAttendedCount || 0;
        const additionalAttended = record?.additionalAttendedCount || 0;

        return (
          <div className="flex gap-2 items-center">
            <p>
              {attended}/{totalSessions}
            </p>
            <p>
              A: {additionalAttended}
            </p>
          </div>
        );
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      filters: selectedView === "All Students" ? [
        { text: "Active", value: "active" },
        { text: "Inactive", value: "inactive" },
        { text: "System Deactivated", value: "system-deactivated" }
      ] : undefined,
      filteredValue: selectedView === "All Students" ? (statusFilter ? [statusFilter] : null) : null,
      filterMultiple: false,
      render: (status) => {
        let color = "blue";
        if (status === "active") color = "green";
        else if (status === "inactive") color = "red";
        else if (status === "system-deactivated") color = "volcano";
        return (
          <Tag color={color} style={{ textTransform: "capitalize" }}>
            {status || "active"}
          </Tag>
        );
      },
    },
    {
      title: 'Regularity',
      key: 'regularity',
      dataIndex: "studentRegularity",
      render: (regularity) => {
        return <RegularityTag regularity={regularity} />
      }
    },

  ];

  if (selectedView === "Current Students") {
    columns.push({
      title: "Faculty",
      key: "faculty",
      render: (_, record) => {
        const isAssigned = !!record.facultyName;
        const source = record.assignmentSource;
        const sourceColor = isAssigned ? (source === "AUTO" ? "blue" : "green") : "orange";
        const sourceLabel = isAssigned ? (source === "AUTO" ? "Auto-Assigned" : "Manual") : "Unassigned";
        const isUnassigned = !isAssigned;
        return (
          <Flex vertical gap={4} align="flex-start">
            <span className="font-medium text-[13px] text-gray-700 leading-none">
              {record.facultyName ?? "—"}
            </span>
            <Flex gap={8} align="center">
              <Tag
                color={sourceColor}
                className="px-2 m-0 rounded-full border-transparent"
                style={{ fontSize: "10px", lineHeight: "16px" }}
              >
                {sourceLabel}
              </Tag>
              {canAssignFaculty && record.slotType !== "demo" && (
                <Button
                  type="link"
                  size="small"
                  className="p-0 h-auto text-[12px]"
                  onClick={(e) => handleOpenAssignModal(record, e)}
                >
                  {isUnassigned ? "+ Assign" : "Reassign"}
                </Button>
              )}
            </Flex>
          </Flex>
        );
      },
    });
  }


  const handleTableChange = (pagination, filters) => {
    // Handle course filter change
    const newCourseFilters = filters.course_name && filters.course_name.length > 0 ? filters.course_name : [];
    const newStatusFilter = filters.status && filters.status.length > 0 ? filters.status[0] : null;

    const courseChanged = JSON.stringify(newCourseFilters.sort()) !== JSON.stringify(selectedCourses.sort());
    const statusChanged = newStatusFilter !== statusFilter;

    if (courseChanged || statusChanged) {
      if (courseChanged) setSelectedCourses(newCourseFilters);
      if (statusChanged) setStatusFilter(newStatusFilter);
      setCurrentPage(1); // Reset to page 1 when filter changes
      updateURL(selectedView, 1);
      // No need to call fetch here - the useEffect will handle it
    }
  };

  // Cache the latest total for the current view so counts don't bleed between tabs
  useEffect(() => {
    if (selectedView === 'All Students' || selectedView === 'Active Students') {
      const count = searchQuery ? searchTotal : total;
      setViewTotals((prev) => ({ ...prev, [selectedView]: count }));
    } else if (selectedView === 'Current Students') {
      setViewTotals((prev) => ({ ...prev, [selectedView]: currentSessionAttendees?.length ?? 0 }));
    } else if (selectedView === 'Todays Students') {
      setViewTotals((prev) => ({ ...prev, [selectedView]: todaysSessionAttendees?.length ?? 0 }));
    }
  }, [total, searchTotal, searchQuery, selectedView, currentSessionAttendees?.length, todaysSessionAttendees?.length]);

  const segmentOptions = useMemo(() => {
    const countFor = (view) => viewTotals[view] ?? 0;

    const makeLabel = (view) => (
      <span className="flex gap-1 items-center">
        {view}
        <Badge
          count={countFor(view)}
          overflowCount={9999}
          style={{ backgroundColor: '#4F651E', fontSize: 10, transform: 'scale(0.9)' }}
          showZero
        />
      </span>
    );


    const views = ['Current Students', 'Active Students', 'All Students'];
    if (user?.role === ROLES.ADMIN || user?.role === ROLES.FACULTY || user?.role === ROLES.OPERATIONS_MANAGER || user.role === ROLES.ACADEMIC_MANAGER) {
      views.push('Todays Students');
    }

    return views.map((v) => ({ label: makeLabel(v), value: v }));
  }, [user?.role, viewTotals]);


  return (
    <>
      {/* Migration Filters - positioned below search, above view selector */}
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <Select
          placeholder="From Branch"
          value={tempFromBranch}
          onChange={(value) => setTempFromBranch(value)}
          allowClear
          style={{ minWidth: 150 }}
          options={allCenters
            .filter((center) => {
              // For admin: exclude selected toBranch
              if (user?.role === ROLES.ADMIN) {
                return center._id !== tempToBranch;
              }
              // For manager: exclude their own center
              return center._id !== user?.center_id;
            })
            .map((center) => ({
              label: center.center_name,
              value: center._id,
            }))}
        />
        <Select
          placeholder={user?.role === ROLES.ADMIN ? "To Branch" : "To Branch (Your Branch)"}
          value={user?.role === ROLES.ADMIN ? tempToBranch : user?.center_id}
          onChange={(value) => setTempToBranch(value)}
          allowClear={user?.role === ROLES.ADMIN}
          disabled={user?.role !== ROLES.ADMIN}
          style={{ minWidth: 200 }}
          options={allCenters
            .filter((center) => {
              // For admin: exclude selected fromBranch
              if (user?.role === ROLES.ADMIN) {
                return center._id !== tempFromBranch;
              }
              // For others: show all
              return true;
            })
            .map((center) => ({
              label: center.center_name,
              value: center._id,
            }))}
        />
        <Button
          type="primary"
          onClick={handleApplyFilters}
        >
          Apply Filters
        </Button>
        <Button
          onClick={handleClearFilters}
        >
          Clear Filters
        </Button>
      </div>

      {/* View Selector */}
      <Segmented
        options={segmentOptions}
        className="mb-3 w-fit"
        value={selectedView}
        onChange={handleSegmentChange}
      />

      {/* Total count line */}
      <div className="mb-2 text-xs text-gray-400">
        Showing{' '}
        <span className="font-semibold text-gray-600">
          {selectedView === 'All Students' || selectedView === 'Active Students'
            ? (searchQuery ? searchTotal : total)
            : studentsToDisplay.length}
        </span>
        {' '}student{((selectedView === 'All Students' || selectedView === 'Active Students'
          ? (searchQuery ? searchTotal : total)
          : studentsToDisplay.length) !== 1) && 's'}
      </div>

      <FacultyStudentCounts data={facultySummary} />

      <Table
        columns={columns}
        dataSource={studentsToDisplay}
        loading={loading}
        onChange={handleTableChange}
        pagination={
          selectedView === "All Students" || selectedView === "Active Students"
            ? {
              current: currentPage,
              onChange: handlePageChange,
              total: searchQuery ? searchTotal : total,
              pageSize: 10,
              showSizeChanger: false,
            }
            : false
        }
        rowClassName={(record) => {
          // Example condition: highlight students with status 'Inactive'
          return record.slotType === "additional" ? "bg-blue-200" : "";
        }}
      />
      <UserDetailsDrawer
        user={selectedUser}
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        showActions
        isStudentDetail
      />
      <Modal
        title={assignModalStudent ? `Assign Faculty — ${assignModalStudent.username}` : "Assign Faculty"}
        open={!!assignModalStudent}
        onCancel={() => setAssignModalStudent(null)}
        footer={null}
        width={680}
        destroyOnClose
      >
        {assignLoading ? (
          <div className="py-6 text-center text-gray-400">Loading faculty...</div>
        ) : !facultyCandidates?.length ? (
          <Empty description="No faculty available" />
        ) : (
          <Table
            rowKey="_id"
            size="small"
            pagination={false}
            loading={assignSubmitLoading}
            dataSource={facultyCandidates}
            columns={[
              {
                title: "Faculty",
                dataIndex: "username",
                render: (name, rec) => (
                  <Flex align="center" gap={8}>
                    <img className="w-7 rounded-full border aspect-square border-border" src={rec?.profile_img || "/images/default.jpg"} alt={name} />
                    <span>{name}</span>
                  </Flex>
                ),
              },
              { title: "Assigned", dataIndex: "assignedCount" },
              { title: "Cap", dataIndex: "dailyAssignmentCap" },
              { title: "Available", dataIndex: "availableCapacity" },
              {
                title: "Status",
                render: (_, rec) => {
                  if (rec.isAssigned) return <Tag color="blue">Assigned</Tag>;
                  if (rec.isEligible) return <Tag color="green">Available</Tag>;
                  return <Tag color="red">Full</Tag>;
                },
              },
              {
                title: "Action",
                render: (_, rec) => (
                  <Button
                    type="primary"
                    size="small"
                    loading={assignSubmitLoading}
                    disabled={!rec.isEligible && !rec.isAssigned}
                    onClick={() => handleAssign(rec._id)}
                  >
                    {rec.isAssigned ? "Reassign" : "Assign"}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Modal>
    </>
  );
}

export default StudentList;
