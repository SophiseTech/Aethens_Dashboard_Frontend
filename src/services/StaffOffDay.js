import handleError from "@utils/handleError";
import { del, get, put } from "@utils/Requests";

// Weekly off days for staff: default days plus per-week exceptions (server: /api/v2/staff-off-days)
class StaffOffDayService {
  /** @param {string} month YYYY-MM */
  async getOffDays(facultyId, month) {
    try {
      const response = await get(`/v2/staff-off-days/${facultyId}?month=${encodeURIComponent(month)}`);
      if (!response || !response.data) throw new Error("Could not load off days");
      return response.data;
    } catch (error) {
      handleError(error);
      throw error;
    }
  }

  /** @param {number[]} offDays two weekday numbers, 0 = Sunday ... 6 = Saturday */
  async setDefault(facultyId, offDays) {
    try {
      const response = await put(`/v2/staff-off-days/${facultyId}/default`, { offDays });
      if (!response || !response.data) throw new Error("Could not save default off days");
      return response.data;
    } catch (error) {
      handleError(error);
      throw error;
    }
  }

  /** @param {string} weekStart Monday of the week, YYYY-MM-DD */
  async setWeek(facultyId, weekStart, offDays) {
    try {
      const response = await put(`/v2/staff-off-days/${facultyId}/weeks/${weekStart}`, { offDays });
      if (!response || !response.data) throw new Error("Could not save off days for the week");
      return response.data;
    } catch (error) {
      handleError(error);
      throw error;
    }
  }

  /** Removes the week's exception so it uses the default off days again. */
  async clearWeek(facultyId, weekStart) {
    try {
      return await del(`/v2/staff-off-days/${facultyId}/weeks/${weekStart}`);
    } catch (error) {
      handleError(error);
      throw error;
    }
  }
}

export default new StaffOffDayService();
