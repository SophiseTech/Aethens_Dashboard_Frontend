import courseService from "@/services/Course";
import diplomaCourseService from "@/services/DiplomaCourse";
import enrollmentService from "@/services/Enrollment";
import studentService from "@/services/Student";
import userService from "@/services/User";
import userStore from "@stores/UserStore";
import { ROLES } from "@utils/constants";
import handleInternalError from "@utils/handleInternalError";
import handleSuccess from "@utils/handleSuccess";
import { create } from "zustand";
import centersStore from "./CentersStore";

const studentStore = create((set, get) => ({
  students: [],
  loading: true,
  lastRefKey: 0,
  total: 0,
  student: {},
  searchResults: [],
  searchLastRefKey: 0,
  searchTotal: 0,
  syllabus: [],
  searchQuery: "",
  currentSessionAttendees: [],
  todaysSessionAttendees: [],
  activeStudentSessions: {},
  projectOpenedStudents: [],
  activeStudent: null,
  reusableIdCards: [],
  enrollment: null,
  enrollmentLoading: false,
  timetable: { batch: null, term: null, slots: [], holidays: [] },
  timetableLoading: false,
  diplomaSummary: null,
  diplomaSummaryLoading: false,
  studentTimetable: { batch: null, term: null, slots: [], holidays: [] },
  studentTimetableLoading: false,
  studentDiplomaSummary: null,
  studentDiplomaSummaryLoading: false,

  getStudentsByCenter: async (limit = 10, page = 1, status = null, courseId = null, fromBranch = null, toBranch = null, excludeDiploma = false) => {
    try {
      set({ loading: true });

      console.log("📤 Fetching students:", { limit, page, status, courseId, fromBranch, toBranch });

      const { user } = userStore.getState();
      const { selectedCenter } = centersStore.getState();

      if (
        user.role !== ROLES.MANAGER &&
        user.role !== ROLES.FACULTY &&
        user.role !== ROLES.ADMIN &&
        user.role !== ROLES.OPERATIONS_MANAGER &&
        user.role !== ROLES.ACADEMIC_MANAGER
      ) {
        throw new Error("Unauthorized");
      }
      let centerId;
      if (user.role === "admin" || user.role === "operations_manager" || user.role === "academic_manager") {
        centerId = selectedCenter;
      } else {
        centerId = user.center_id;
      }

      // Calculate the offset based on the page number and limit
      const offset = (page - 1) * limit;

      // Fetch users with pagination and optional status filter
      const { users, total } = await userService.getByRoleByCenter(
        ROLES.STUDENT,
        centerId,
        offset, // Pass the offset for pagination
        limit,
        status, // Pass the status filter
        courseId, // Pass the course filter
        fromBranch, // Pass the fromBranch filter
        toBranch, // Pass the toBranch filter
        excludeDiploma // Pass the diploma-exclusion filter
      );

      if (users) {
        // Replace the existing students with the new data for the current page
        console.log("📥 Received students:", users.length, "Total:", total);
        set({ students: users, total });
      }
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  getReusableCards: async (centerId) => {
    try {
      set({ loading: true });
      const response = await studentService.getReusableCards(centerId);
      set({ reusableIdCards: response || [] });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  getCurrentSessionAttendees: async () => {
    try {
      set({ loading: true });
      const { user } = userStore.getState();
      const { selectedCenter } = centersStore.getState();
      if ((user.role === "admin" || user.role === "operations_manager" || user.role === "academic_manager") && selectedCenter) {
        const users = await userService.getCurrentSessionAttendees(
          selectedCenter
        );
        if (users) {
          users.sort((a, b) => {
            if (b.isPresent !== a.isPresent) return b.isPresent - a.isPresent;
            return new Date(b.createdAt) - new Date(a.createdAt);
          });
          set({ currentSessionAttendees: users });
        }
      } else {
        const users = await userService.getCurrentSessionAttendees();
        if (users) {
          users.sort((a, b) => {
            if (b.isPresent !== a.isPresent) return b.isPresent - a.isPresent;
            return new Date(b.createdAt) - new Date(a.createdAt);
          });
          set({ currentSessionAttendees: users });
        }
      }
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },

  getTodaysSessionAttendees: async (user, selectedCenter) => {
    try {
      set({ loading: true });
      console.log(user);

      if (user.role !== ROLES.ADMIN && user.role !== ROLES.FACULTY && user.role !== ROLES.OPERATIONS_MANAGER && user.role !== ROLES.ACADEMIC_MANAGER)
        throw new Error("Unauthorized access!");

      let effectiveCenterId;

      if ((user.role === ROLES.ADMIN || user.role === ROLES.OPERATIONS_MANAGER || user.role === ROLES.ACADEMIC_MANAGER) && selectedCenter) {
        effectiveCenterId = selectedCenter;
      } else {
        effectiveCenterId = user.center_id;
      }

      const users = await userService.getTodaysSessionAttendees(effectiveCenterId);

      if (users) {
        users.sort((a, b) => {
          if (b.isPresent !== a.isPresent) return b.isPresent - a.isPresent;
          return new Date(b.createdAt) - new Date(a.createdAt);
        });
        set({ todaysSessionAttendees: users });
      }

    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },

  enroll: async (data) => {
    try {
      set({ loading: true });
      const { students } = get();
      const { user } = userStore.getState();
      if (user.role !== ROLES.MANAGER && user.role !== ROLES.ADMIN)
        throw new Error("Unauthorized");
      const response = await studentService.enroll(data);
      set({ students: [...students, response.data] });
      return response;
    } catch (error) {
      handleInternalError(error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  getStudentSyllabus: async (userId, filters = {}) => {
    try {
      set({ loading: true });
      // BookedSessions (enrollment) determines whether this student is in a
      // short-term or diploma course — Student profile has no course-type field.
      const enrollment = await enrollmentService.getMyEnrollment(userId);
      const response = enrollment?.courseType === "diploma"
        ? await diplomaCourseService.getStudentSyllabus(userId, filters)
        : await courseService.getStudentSyllabus(userId, filters);
      set({ syllabus: response });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  getMyEnrollment: async (userId) => {
    try {
      set({ enrollmentLoading: true });
      const enrollment = await enrollmentService.getMyEnrollment(userId);
      set({ enrollment: enrollment || null });
      return enrollment;
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ enrollmentLoading: false });
    }
  },
  getMyDiplomaSummary: async () => {
    try {
      set({ diplomaSummaryLoading: true });
      const summary = await studentService.getMyDiplomaSummary();
      set({ diplomaSummary: summary || null });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ diplomaSummaryLoading: false });
    }
  },
  getMyTimetable: async (month, year) => {
    try {
      set({ timetableLoading: true });
      const timetable = await studentService.getMyTimetable({ month, year });
      set({ timetable: timetable || { batch: null, term: null, slots: [], holidays: [] } });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ timetableLoading: false });
    }
  },
  getStudentDiplomaSummary: async (studentId) => {
    try {
      set({ studentDiplomaSummaryLoading: true });
      const summary = await studentService.getStudentDiplomaSummary(studentId);
      set({ studentDiplomaSummary: summary || null });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ studentDiplomaSummaryLoading: false });
    }
  },
  getStudentTimetable: async (studentId, month, year) => {
    try {
      set({ studentTimetableLoading: true });
      const timetable = await studentService.getStudentTimetable(studentId, { month, year });
      set({ studentTimetable: timetable || { batch: null, term: null, slots: [], holidays: [] } });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ studentTimetableLoading: false });
    }
  },
  search: async (limit, filters = {}, page = 1) => {
    try {
      set({ loading: true });

      // Calculate the offset based on the page number and limit
      const offset = (page - 1) * limit;

      // Fetch search results with pagination parameters
      const { users, total } = await userService.search(
        offset, // Pass the offset for pagination
        limit,
        filters
      );

      if (users) {
        // Replace the existing search results with the new data for the current page
        set({
          searchResults: users,
          searchTotal: total,
          searchQuery: filters.searchQuery,
        });
      }
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  setSearchQuery: (query) => set({ searchQuery: query }),
  editUser: async (id, updateData) => {
    try {
      set({ loading: true });
      if (!id || !updateData) throw new Error("Bad Data");
      const { students, searchResults, searchQuery } = get();
      const { user } = userStore.getState();
      const student = await userService.edit(id, updateData);
      if (student) {
        if (searchQuery) {
          const updatedSearchResults = searchResults?.map((item) =>
            item._id.toString() === student._id.toString() ? { ...item, ...updateData } : item
          );
          set({ searchResults: updatedSearchResults });
        } else {
          const updatedStudents = students?.map((item) =>
            item._id.toString() === student._id.toString() ? student : item
          );
          set({ students: updatedStudents });
        }
        if (user.role !== ROLES.STUDENT) {
          set({ activeStudent: student })
        }
        handleSuccess("User details updated Succesfully");
      }
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  deactivateStudent: async (id, cardReturned = false, deactivationDetails = {}) => {
    try {
      set({ loading: true });
      if (!id) throw new Error("Bad Data");
      await userService.deactivateUsers(id, cardReturned, deactivationDetails);
      const { students } = get();
      if (students) {
        const updatedStudents = students.map((item) =>
          item._id === id
            ? {
              ...item,
              status: "inactive",
              deactivation_reason: deactivationDetails.reason,
              deactivation_reason_other: deactivationDetails.reasonOther,
              deactivated_at: deactivationDetails.deactivatedAt,
            }
            : item
        );
        set({ students: updatedStudents });
        handleSuccess("User details updated Succesfully");
      }
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  // Deactivation/activation history of one student (not kept in the store — the drawer
  // loads it when opened)
  getStatusHistory: async (id) => {
    if (!id) return [];
    return (await userService.getStatusHistory(id)) || [];
  },
  activateStudent: async (id) => {
    try {
      set({ loading: true });
      if (!id) throw new Error("Bad Data");
      await userService.activateUsers(id);
      const { students } = get();
      if (students) {
        const updatedStudents = students.map((item) =>
          item._id === id
            ? { ...item, status: "active", deactivation_reason: undefined, deactivation_reason_other: undefined, deactivated_at: undefined }
            : item
        );
        set({ students: updatedStudents });
        handleSuccess("User details updated Succesfully");
      }
    } catch (error) {
      handleInternalError(error);
    }
  },
  markCourseCompleted: async (id) => {
    try {
      set({ loading: true });
      if (!id) throw new Error("Bad Data");
      const result = await studentService.markCourseCompleted(id);
      const { students, searchResults, activeStudent } = get();

      const updater = (item) =>
        item._id === id
          ? { ...item, isCourseCompleted: true, enrollmentStatus: "completed" }
          : item;

      if (students) {
        set({ students: students.map(updater) });
      }
      if (searchResults) {
        set({ searchResults: searchResults.map(updater) });
      }
      if (activeStudent && activeStudent._id === id) {
        set({ activeStudent: updater(activeStudent) });
      }
      return result;
    } catch (error) {
      handleInternalError(error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  getActiveSessions: async (id) => {
    try {
      set({ loading: true });
      if (!id) throw new Error("Bad Data");
      const response = await studentService.getActiveSessions(id);
      const { activeStudentSessions } = get();
      const updatedStudentSessions = {
        ...activeStudentSessions,
        [id]: response,
      };
      set({ activeStudentSessions: updatedStudentSessions });
      return response;
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  getProjectOpenedStudents: async () => {
    try {
      set({ loading: true });
      const response = await studentService.getProjectOpenedStudents();
      set({ projectOpenedStudents: response });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  getStudentById: async (userId, filters) => {
    try {
      set({ loading: true });
      const response = await studentService.getUserById(userId, filters);
      set({ activeStudent: response });
    } catch (error) {
      handleInternalError(error);
    } finally {
      set({ loading: false });
    }
  },
  setActiveStudent: (student) => {
    try {
      set({ activeStudent: student })
    } catch (error) {
      handleInternalError(error)
    }
  }
}));

export default studentStore;
