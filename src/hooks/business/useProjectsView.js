import { useFinalProject } from "@hooks/useFinalProject";
import useUser from "@hooks/useUser";
import { ROLES } from "@utils/constants";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

function useProjectsView() {
  const { user } = useUser();
  const { studentId } = useParams()
  const { listProjects, projectsInfo, loading } = useFinalProject()
  const nav = useNavigate()
  const [showAllLevels, setShowAllLevels] = useState(false)

  const viewContext = {
    userRole: user.role,
    isManagerView: user.role === ROLES.MANAGER || user.role === ROLES.ACADEMIC_MANAGER || user.role === ROLES.OPERATIONS_MANAGER || user.role === ROLES.ADMIN,
    isFacultyView: user.role === ROLES.FACULTY,
    targetStudentId: studentId || user._id,
  }

  const handleViewProjectDetails = (project) => {
    if (viewContext.isManagerView) {
      nav(`/manager/final-project/${project._id}/student/${studentId}/phases`)
    } else if (viewContext.isFacultyView) {
      nav(`/faculty/final-project/${project._id}/student/${studentId}/phases`)
    } else {
      nav(`/student/final-project/${project._id}/phases`)
    }
  }

  useEffect(() => {
    listProjects({
      // Default: the current level only. "All levels" is ordered oldest first.
      query: { studentId: viewContext.targetStudentId, levelScope: showAllLevels ? "all" : "current" },
      pagination: { page: 1, limit: 10, sort: { createdAt: 1 } },
      populate: [
        {
          path: "studentId",
          select: "username"
        },
        {
          path: "facultyId",
          select: "username"
        },
        {
          path: 'courseId',
          select: "course_name level"
        }
      ]
    })
  }, [viewContext.targetStudentId, projectsInfo.pagination, showAllLevels]);


  return {
    projectsInfo,
    loading,
    viewContext,
    handleViewProjectDetails,
    showAllLevels,
    toggleAllLevels: () => setShowAllLevels(prev => !prev)
  }
}

export default useProjectsView