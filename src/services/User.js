import handleError from "@utils/handleError"
import { get, post, put } from "@utils/Requests"

class UserService {
  async getByRoleByCenter(role, centerId, lastRefKey = 0, limit = 10, status = null, courseIds = null, fromBranch = null, toBranch = null, excludeDiploma = false, picker = false) {
    try {
      if (!role || !centerId) throw new Error("Bad Data")
      const payload = {
        role: role,
        centerId: centerId === null ? 'all' : centerId
      }

      // Staff dropdown: active only, minus the viewer's exclusions (enforced by the server)
      if (picker) {
        payload.picker = true;
      }

      // Add status filter if provided
      if (status) {
        payload.status = status;
      }

      if (excludeDiploma) {
        payload.excludeDiploma = true;
      }

      // Add course filter if provided (can be array or single value)
      if (courseIds && (Array.isArray(courseIds) ? courseIds.length > 0 : courseIds)) {
        payload.course_ids = Array.isArray(courseIds) ? courseIds : [courseIds];
      }

      // Add migration filters if provided
      if (fromBranch) {
        payload.fromBranch = fromBranch;
      }

      if (toBranch) {
        payload.toBranch = toBranch;
      }

      const response = await post(`/user/getByRoleByCenter?lastRefKey=${lastRefKey}&limit=${limit}`, payload)
      if (!role) throw new Error("Bad Data")

      if (!response || !response.data) throw new Error("An error occured. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  async getSummary(filters = {}) {
    try {
      const response = await post(`/user/summary`, { filters })
      if (!response || !response.data) throw new Error("An error occured. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  // Students behind the dashboard "Enrolled Students" count — { students, total }
  async getSummaryStudents({ centerId, from, to, search, page, limit }) {
    const response = await post(`/user/summary/students`, { centerId, from, to, search, page, limit })
    if (!response || !response.data) throw new Error("An error occured. Please try again")
    return response.data
  }

  async getCurrentSessionAttendees(centerId) {
    try {
      const response = !centerId ? await post(`/user/getCurrentSessionAttendees`,) : await post(`/user/getCurrentSessionAttendees`, { centerId })
      if (!response || !response.data) throw new Error("An error occured. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  async getTodaysSessionAttendees(centerId) {
    try {
      if (!centerId) throw new Error("Bad Data");
      const response = await post(`/user/getTodaysSessionAttendees`, { centerId });
      if (!response || !response.data) throw new Error("An error occured. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  async edit(id, data) {
    try {
      const response = await put(`/user/edit/${id}`, data)
      if (!response || !response.data) throw new Error("An error occured. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  async search(lastRef = 0, limit = 10, filters) {
    try {
      const response = await post(`/user/search?lastRefKey=${lastRef}&limit=${limit}`, {
        filters
      })
      if (!response || !response.data) throw new Error("An error occured. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  // closePendingFeeBills: cancel the student's unpaid course-fee bills (material bills untouched)
  async deactivateUsers(userId, cardReturned = false, { reason, reasonOther, deactivatedAt, closePendingFeeBills = false } = {}) {
    try {
      await post(`/user/deactivateUser`, { userId, cardReturned, reason, reasonOther, deactivatedAt, closePendingFeeBills })
    } catch (error) {
      handleError(error)
    }
  }

  async activateUsers(userId) {
    try {
      await post(`/user/activateUser`, { userId })
    } catch (error) {
      handleError(error)
    }
  }

  // Deactivation/activation history (newest first), performedBy populated with username
  async getStatusHistory(userId) {
    try {
      const response = await get(`/user/${userId}/status-history`)
      return response?.data || []
    } catch (error) {
      handleError(error)
    }
  }

  async getUsers(filters = {}) {
    try {
      // Use dedicated getManagers endpoint
      const response = await post(`/user/getManagers`, {
        centerId: filters.center_id || "all",
        includeSalesExecutives: filters.includeSalesExecutives === true,
        picker: filters.picker === true,
      })
      if (!response || !response.data) throw new Error("An error occurred. Please try again")
      return response.data
    } catch (error) {
      handleError(error)
    }
  }

  async getFacultyAssignmentStats(centerId) {
    try {
      const response = await post(`/user/facultyAssignmentStats`, { centerId: centerId || "all" });
      if (!response || !response.data) throw new Error("An error occurred. Please try again");
      return response.data;
    } catch (error) {
      handleError(error);
    }
  }

  // Fire-and-forget usage beacon; failures are silent so they never bother the user
  async recordAppUsage({ event, mode, platform }) {
    try {
      await post(`/user/app-usage`, { event, mode, platform });
    } catch {
      // Analytics only
    }
  }

  async searchUsersV2(search, limit = 10) {
    try {
      const params = new URLSearchParams({
        search: search || "",
        limit: limit,
      }).toString();
      const response = await get(`/v2/users?${params}`);
      return response?.data?.data ?? [];
    } catch (error) {
      handleError(error);
      return [];
    }
  }
}

const userService = new UserService()
export default userService
