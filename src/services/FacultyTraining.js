import handleError from "@utils/handleError";
import { get, post, put } from "@utils/Requests";

const unwrap = (response) => {
  if (!response) throw new Error("An error occurred. Please try again");
  return response.data;
};

class FacultyTrainingService {
  async getMyProgram() {
    try {
      return unwrap(await get(`/ftp/my`));
    } catch (error) {
      handleError(error);
    }
  }

  async submitTask(taskId, { note, attachments }) {
    try {
      return unwrap(await post(`/ftp/tasks/${taskId}/submit`, { note, attachments }));
    } catch (error) {
      handleError(error);
    }
  }

  async getReviewQueue() {
    try {
      return unwrap(await get(`/ftp/review-queue`));
    } catch (error) {
      handleError(error);
    }
  }

  async reviewTask(taskId, { decision, comment }) {
    try {
      return unwrap(await post(`/ftp/tasks/${taskId}/review`, { decision, comment }));
    } catch (error) {
      handleError(error);
    }
  }

  async getTask(taskId) {
    try {
      return unwrap(await get(`/ftp/tasks/${taskId}`));
    } catch (error) {
      handleError(error);
    }
  }

  async skipTask(taskId, reason) {
    try {
      return unwrap(await post(`/ftp/tasks/${taskId}/skip`, { reason }));
    } catch (error) {
      handleError(error);
    }
  }

  async revertSkip(taskId) {
    try {
      return unwrap(await post(`/ftp/tasks/${taskId}/revert-skip`, {}));
    } catch (error) {
      handleError(error);
    }
  }

  async startProgram(facultyId, startDate) {
    try {
      return unwrap(await post(`/ftp/programs/${facultyId}/start`, { startDate }));
    } catch (error) {
      handleError(error);
    }
  }

  async getOverview(centerId) {
    try {
      const query = centerId ? `?centerId=${centerId}` : "";
      return unwrap(await get(`/ftp/overview${query}`));
    } catch (error) {
      handleError(error);
    }
  }

  async getAssignableFaculty(centerId) {
    try {
      const query = centerId ? `?centerId=${centerId}` : "";
      return unwrap(await get(`/ftp/assignable${query}`));
    } catch (error) {
      handleError(error);
    }
  }

  async getFlags(type, centerId) {
    try {
      const params = new URLSearchParams({ type });
      if (centerId) params.set("centerId", centerId);
      return unwrap(await get(`/ftp/flags?${params.toString()}`));
    } catch (error) {
      handleError(error);
    }
  }

  async getLogs(filters = {}, page = 1, limit = 50) {
    try {
      const params = new URLSearchParams({ page, limit });
      Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
      return unwrap(await get(`/ftp/logs?${params.toString()}`));
    } catch (error) {
      handleError(error);
    }
  }

  async getTemplates() {
    try {
      return unwrap(await get(`/ftp/templates`));
    } catch (error) {
      handleError(error);
    }
  }

  async updateTemplate(id, data) {
    try {
      return unwrap(await put(`/ftp/templates/${id}`, data));
    } catch (error) {
      handleError(error);
    }
  }
}

const facultyTrainingService = new FacultyTrainingService();
export default facultyTrainingService;
