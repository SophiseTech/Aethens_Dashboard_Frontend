import Protected from "@components/layouts/Protected";
import SidebarLayout from "@components/layouts/Sidebar";
import { ROLES, SELF_ATTENDANCE_ROLES } from "@utils/constants";
import { Spin } from "antd";
import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";

const ManagerStudents = lazy(() => import("@pages/Students/ManagerStudents"))
const FacultyCourses = lazy(() => import("@pages/Courses/FacultyCourses"))
const PayslipDetails = lazy(() => import("@pages/Payslips/components/PayslipDetails"))
const FacultyPayslips = lazy(() => import("@pages/Payslips/Faculty"))
const FacultyAcitivities = lazy(() => import("@pages/Activities/FacultyAcitivities"))
const Activities = lazy(() => import("@pages/Activities"))
const ManagerMaterials = lazy(() => import("@pages/ManagerMaterials"))
const FacultyDevelopmentProgram = lazy(() => import("@pages/FacultyDevelopmentProgram/Faculty"))
const FacultyTraining = lazy(() => import("@pages/FacultyTraining/Faculty"))
const FacultyAttendance = lazy(() => import("@pages/Attendance/FacultyAttendance"))
const DiplomaAttendance = lazy(() => import("@pages/Attendance/DiplomaAttendance"))
const ManagerCourseHistory = lazy(() => import("@pages/CourseHistory/ManagerCourseHistory"))
const Slots = lazy(() => import("@pages/Slots/ManagerSlots"))
const MyAttendance = lazy(() => import("@pages/FacultyAttendance/MyAttendance"))
const MyLeaves = lazy(() => import("@pages/FacultyLeaves/MyLeaves"))
const MyItems = lazy(() => import("@pages/StaffItems/MyItems"))
const AddSessionStatus = lazy(() => import("@pages/Students/AddSessionStatus"))
const SyllabusGallery = lazy(() => import("@pages/SyllabusGallery"))
const StudentSyllabus = lazy(() => import("@pages/Syllabus/StudentSyllabus"))
const FinalProjectStudentView = lazy(() => import("@pages/FinalProject/Components/FinalProjectStudentView"))
const PhaseDetails = lazy(() => import("@pages/FinalProject/PhaseDetails"))
const StudentProjectDetails = lazy(() => import("@pages/FinalProject/StudentProjectDetails"))
export const LazyLoader = ({ element }) => {
  const location = useLocation();
  return (<Suspense
    fallback={
      <div className="w-full h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    }
    key={location.pathname}
  >
    {element}
  </Suspense>)
};


export const facultyRoutes = [
  {
    element: <Protected roles={[ROLES.FACULTY]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/faculty/students",
            element: <LazyLoader element={<ManagerStudents />} />,
            title: "Students"
          },
          {
            path: "/faculty/courses",
            element: <LazyLoader element={<FacultyCourses />} />,
            title: "Courses"
          },
          {
            path: "/faculty/activities/:id",
            element: <LazyLoader element={<FacultyAcitivities />} />,
            title: "Courses"
          },
          {
            path: "/faculty/faculty-development-program",
            element: <LazyLoader element={<FacultyDevelopmentProgram />} />,
            title: "Courses"
          },
          {
            path: "/faculty/ftp",
            element: <LazyLoader element={<FacultyTraining />} />,
            title: "My Training"
          },
          {
            path: "/faculty/activities/student/:id",
            element: (
              <LazyLoader element={<Activities />} />
            ),
            title: "Activities",
          },
          {
            path: "/faculty/materials",
            element: <LazyLoader element={<ManagerMaterials />} />,
            title: "Materials"
          },
          {
            path: "/faculty/payslips",
            element: <LazyLoader element={<FacultyPayslips />} />,
            title: "Payslips",
            children: [
              {
                path: ":id",
                element: <LazyLoader element={<PayslipDetails />} />,
                title: "Payslips"
              },
            ]
          },
          {
            path: "/faculty/attendance/:id/c/:course_id",
            element: (
              <LazyLoader element={<FacultyAttendance />} />
            ),
            title: "Attendance",
          },
          {
            path: "/faculty/diploma-attendance/:id",
            element: (
              <LazyLoader element={<DiplomaAttendance />} />
            ),
            title: "Diploma Attendance",
          },
          {
            path: "/faculty/slots",
            element: (
              <LazyLoader element={<Slots />} />
            ),
            title: "Attendance",
          },
          {
            path: "/faculty/courseHistory/:studentId",
            element: <LazyLoader element={<ManagerCourseHistory />} />,
            title: "Materials"
          },
          {
            path: "/faculty/session-status/:studentId",
            element: <LazyLoader element={<AddSessionStatus />} />,
            title: "Add Session Status"
          },
          {
            path: "/faculty/syllabus-gallery",
            element: <LazyLoader element={<SyllabusGallery />} />,
            title: "Syllabus Gallery",
          },
          {
            path: "/faculty/student-syllabus",
            element: <LazyLoader element={<StudentSyllabus />} />,
            title: "Student Syllabus",
          },
          {
            path: "/faculty/final-project/student/:studentId/details",
            element: <LazyLoader element={<FinalProjectStudentView />} />,
            title: "Slots",
          },
          {
            path: "/faculty/final-project/:projectId/student/:studentId/phases",
            element: <LazyLoader element={<StudentProjectDetails />} />,
            title: "Payslips"
          },
          {
            path: "/faculty/final-project/:projectId/student/:studentId/phase/:phaseId",
            element: (
              <LazyLoader element={<PhaseDetails />} />
            ),
            title: "Slots",
          },
        ]
      }
    ]
  },
  {
    element: <Protected roles={SELF_ATTENDANCE_ROLES} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/faculty/my-attendance",
            element: <LazyLoader element={<MyAttendance />} />,
            title: "My Attendance"
          },
          {
            path: "/faculty/my-leaves",
            element: <LazyLoader element={<MyLeaves />} />,
            title: "My Leaves"
          },
          {
            path: "/faculty/my-items",
            element: <LazyLoader element={<MyItems />} />,
            title: "My Items"
          },
        ]
      }
    ]
  }
]