import { lazy, Suspense } from "react";
import Protected from "@components/layouts/Protected";
import SidebarLayout from "@components/layouts/Sidebar";
import { ROLES } from "@utils/constants";
import { Spin } from "antd";
import { useLocation } from "react-router-dom";
import FinalProjectPage from "@pages/FinalProject";
import AddSessionStatus from "@pages/Students/AddSessionStatus";

const Login = lazy(() => import("@pages/Login"));
const DiplomaPreRegistration = lazy(() => import("@pages/DiplomaPreRegistration"));
const TermsAndConditions = lazy(() => import("@pages/TermsAndConditions"));
const Dashboard = lazy(() => import("@pages/Dashboard"));
const Gallery = lazy(() => import("@pages/Gallery"));
const ActivityGallery = lazy(() => import("@pages/ActivityGallery"));
const Materials = lazy(() => import("@pages/Materials"));
const Activities = lazy(() => import("@pages/Activities"));
const Slots = lazy(() => import("@pages/Slots"));
const ManagerMaterials = lazy(() => import("@pages/ManagerMaterials"));
const Syllabus = lazy(() => import("@pages/Syllabus/Syllabus"));
const StudentSyllabus = lazy(() => import("@pages/Syllabus/StudentSyllabus"));
const Attendance = lazy(() => import("@pages/Attendance"));
const Bills = lazy(() => import("@pages/Bills"));
const BillDetails = lazy(() => import("@pages/Bills/Components/BillDetails"));
const MarkAttendance = lazy(() => import("@pages/Temp/MarkAttendance"));
const MarkFacultyAttendance = lazy(() => import("@pages/Temp/MarkFacultyAttendance"));
const ManagerCourseHistory = lazy(() => import("@pages/CourseHistory/ManagerCourseHistory"));
const StudentAnnouncement = lazy(() => import("@pages/Announcement/StudentAnnouncement"));
const PhaseDetails = lazy(() => import("@pages/FinalProject/PhaseDetails"));
const PhaseListPage = lazy(() => import("@pages/FinalProject/PhaseList"));
const AdminFacultyAttendance = lazy(() => import("@pages/AdminAttendance/AdminFacultyAttendance"));
const ManagerPayslips = lazy(() => import("@pages/Payslips/Manager"));
const PayslipDetails = lazy(() => import("@pages/Payslips/components/PayslipDetails"));
const AdminLeaves = lazy(() => import("@pages/AdminLeaves/AdminLeaves"));
const EditNewsletter = lazy(() => import("@pages/admin/Newsletters/EditNewsletter"));
const EditShopItem = lazy(() => import("@pages/admin/ShopItems/EditShopItem"));
const EditArtWork = lazy(() => import("@pages/admin/ArtWorks/EditArtWork"));
const EditStudentOfTheWeek = lazy(() => import("@pages/admin/StudentOfTheWeek/EditStudentOfTheWeek"));
const AdminCourses = lazy(() => import("@pages/AdminCourses"));
const AdminDiplomaCourses = lazy(() => import("@pages/AdminDiplomaCourses"));
const AdminDiplomaBatches = lazy(() => import("@pages/AdminDiplomaBatches"));
const AdminDiplomaIntakes = lazy(() => import("@pages/AdminDiplomaIntakes"));
const AdminDiplomaTimetable = lazy(() => import("@pages/AdminDiplomaTimetable"));
const AdminUsers = lazy(() => import("@pages/admin/Users"));
const AdminEditUser = lazy(() => import("@pages/admin/Users/EditUser"));
const AdminCenters = lazy(() => import("@pages/admin/Centers"));
const AdminPaymentLinks = lazy(() => import("@pages/admin/PaymentLinks"));
const AdminBlogPosts = lazy(() => import("@pages/admin/BlogPosts"));
const EditBlogPost = lazy(() => import("@pages/admin/BlogPosts/EditBlogPost"));
const AdminNewsletters = lazy(() => import("@pages/admin/Newsletters"));
const AdminShopItems = lazy(() => import("@pages/admin/ShopItems"));
const AdminArtWorks = lazy(() => import("@pages/admin/ArtWorks"));
const AdminStudentOfTheWeek = lazy(() => import("@pages/admin/StudentOfTheWeek"));
const AdminLatestVideos = lazy(() => import("@pages/admin/LatestVideos"));
const Certificates = lazy(() => import("@pages/Certificates"));
const SlotRequestRedirect = lazy(() => import("@pages/Slots/Components/SlotRequestRedirect"));
const NotificationsRedirect = lazy(() => import("@pages/Notifications/NotificationsRedirect"));

// `stableKey` opts a route out of the pathname-keyed Suspense. Parent routes that
// own an <Outlet> must set it, otherwise opening a child route (e.g. /bills/:id)
// changes location.pathname, remounts this Suspense, and tears down the parent page.
const LazyLoader = ({ children, stableKey = false }) => {
  const location = useLocation()
  return (<Suspense
    fallback={
      <div className="flex justify-center items-center w-full h-screen">
        <Spin size="large" />
      </div>
    }
    key={stableKey ? "static" : location.pathname}
  >
    {children}
  </Suspense>)
};

export const generalRoutes = [
  {
    path: "auth/login",
    element: (
      <LazyLoader>
        <Login />
      </LazyLoader>
    ),
    title: "Login | School Of Aethens",
  },
  {
    path: "diploma/apply",
    element: (
      <LazyLoader>
        <DiplomaPreRegistration />
      </LazyLoader>
    ),
    title: "Diploma Pre-Registration | School Of Athens",
  },
  {
    path: "terms-conditions",
    element: (
      <LazyLoader>
        <TermsAndConditions />
      </LazyLoader>
    ),
    title: "Terms and Conditions | School Of Athens",
  },
  {
    element: <Protected roles={[ROLES.STUDENT, ROLES.MANAGER, ROLES.FACULTY, ROLES.ADMIN, ROLES.OPERATIONS_MANAGER, ROLES.ACADEMIC_MANAGER, ROLES.MEDIA_MANAGER, ROLES.PURCHASE_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.HR]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/",
            element: (
              <LazyLoader>
                <Dashboard />
              </LazyLoader>
            ),
            title: "Dashboard",
          },
          {
            path: "/markAttendance",
            element: (
              <LazyLoader>
                <MarkAttendance />
              </LazyLoader>
            ),
            title: "Dashboard",
          },
          {
            path: "/markFacultyAttendance",
            element: (
              <LazyLoader>
                <MarkFacultyAttendance />
              </LazyLoader>
            ),
            title: "Dashboard",
          },
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.FACULTY, ROLES.MANAGER, ROLES.ADMIN, ROLES.MEDIA_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/gallery",
            element: (
              <LazyLoader>
                <Gallery />
              </LazyLoader>
            ),
            title: "Gallery",
          }
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.FACULTY, ROLES.MANAGER, ROLES.ADMIN, ROLES.ACADEMIC_MANAGER, ROLES.MEDIA_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/activity-gallery",
            element: (
              <LazyLoader>
                <ActivityGallery />
              </LazyLoader>
            ),
            title: "Activity Gallery",
          }
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.FACULTY, ROLES.STUDENT, ROLES.ACADEMIC_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/syllabus/:courseId/:studentId?",
            element: (
              <LazyLoader>
                <Syllabus />
              </LazyLoader>
            ),
            title: "Syllabus",
          }
        ],
      },
    ],
  },
  {
    element: <Protected roles={["student"]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/materials",
            element: (
              <LazyLoader>
                <Materials />
              </LazyLoader>
            ),
            title: "Materials",
          },
          {
            path: "/activities",
            element: (
              <LazyLoader>
                <Activities />
              </LazyLoader>
            ),
            title: "Activities",
          },
          {
            path: "/slots",
            element: (
              <LazyLoader>
                <Slots />
              </LazyLoader>
            ),
            title: "Slots",
          },
          {
            path: "/slot-requests",
            element: (
              <LazyLoader>
                <SlotRequestRedirect />
              </LazyLoader>
            ),
            title: "Slot Requests",
          },
          {
            path: "/slot-requests/:id",
            element: (
              <LazyLoader>
                <SlotRequestRedirect />
              </LazyLoader>
            ),
            title: "Slot Requests",
          },
          {
            path: "/notifications",
            element: (
              <LazyLoader>
                <NotificationsRedirect />
              </LazyLoader>
            ),
            title: "Notifications",
          },
          {
            path: "/attendance",
            element: (
              <LazyLoader>
                <Attendance />
              </LazyLoader>
            ),
            title: "Slots",
          },
          {
            path: "/attendance/c/:courseId",
            element: (
              <LazyLoader>
                <Attendance />
              </LazyLoader>
            ),
            title: "Slots",
          },
          {
            path: "/courseHistory",
            element: (
              <LazyLoader>
                <ManagerCourseHistory />
              </LazyLoader>
            ),
            title: "Slots",
          },
          {
            path: "/bills",
            element: <LazyLoader stableKey>
              <Bills />
            </LazyLoader>,
            title: "Bills",
            children: [
              {
                path: ":id",
                element: <LazyLoader>
                  <BillDetails />
                </LazyLoader>,
                title: "Bills"
              },
            ]
          },
          {
            path: "/student/announcements",
            element: (
              <LazyLoader>
                <StudentAnnouncement />
              </LazyLoader>
            ),
            title: "Slots",
          },
          {
            path: "/student/final-project",
            element: <FinalProjectPage />,
            title: "Slots",
          },
          {
            path: "/student/final-project/:projectId/phases",
            element: <LazyLoader><PhaseListPage /></LazyLoader>,
            title: "Slots",
          },
          {
            path: "/student/final-project/:projectId/phase/:phaseId",
            element: (
              <LazyLoader>
                <PhaseDetails />
              </LazyLoader>
            ),
            title: "Slots",
          },
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.OPERATIONS_MANAGER, ROLES.ACADEMIC_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/admin/users",
            element: (
              <LazyLoader>
                <AdminUsers />
              </LazyLoader>
            ),
            title: "Staff",
          }
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.OPERATIONS_MANAGER, ROLES.ACADEMIC_MANAGER, ROLES.HR]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/manager/payslips",
            element: <LazyLoader element={<ManagerPayslips />} />,
            title: "Payslips",
            children: [
              {
                path: ":id",
                element: <LazyLoader element={<PayslipDetails />} />,
                title: "Payslips"
              },
            ]
          },
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.OPERATIONS_MANAGER, ROLES.HR]} />,

    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/admin/faculty-attendance",
            element: (
              <LazyLoader>
                <AdminFacultyAttendance />
              </LazyLoader>
            ),
            title: "Faculty Attendance",
          },
          {
            path: "/admin/manage-leaves",
            element: (
              <LazyLoader>
                <AdminLeaves />
              </LazyLoader>
            ),
            title: "Manage Leaves",
          },
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.OPERATIONS_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/admin/users/new",
            element: (
              <LazyLoader>
                <AdminEditUser />
              </LazyLoader>
            ),
            title: "Add User",
          },
          {
            path: "/admin/users/:id",
            element: (
              <LazyLoader>
                <AdminEditUser />
              </LazyLoader>
            ),
            title: "Edit User",
          },
        ]
      }
    ]
  },
  {
    element: <Protected roles={[ROLES.ADMIN]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [

          {
            path: "/admin/centers",
            element: (
              <LazyLoader>
                <AdminCenters />
              </LazyLoader>
            ),
            title: "Centers",
          },
          {
            path: "/admin/payment-links",
            element: (
              <LazyLoader>
                <AdminPaymentLinks />
              </LazyLoader>
            ),
            title: "Payment Links",
          },
          {
            path: "/admin/certificates",
            element: (
              <LazyLoader>
                <Certificates />
              </LazyLoader>
            ),
            title: "Certificates",
          },
          {
            path: "/admin/courses",
            element: (
              <LazyLoader>
                <AdminCourses />
              </LazyLoader>
            ),
            title: "Courses",
          },
          {
            path: "/admin/diploma-courses",
            element: (
              <LazyLoader>
                <AdminDiplomaCourses />
              </LazyLoader>
            ),
            title: "Diploma Courses",
          },
          {
            path: "/admin/diploma-batches",
            element: (
              <LazyLoader>
                <AdminDiplomaBatches />
              </LazyLoader>
            ),
            title: "Diploma Batches",
          },
          {
            path: "/admin/diploma-intakes",
            element: (
              <LazyLoader>
                <AdminDiplomaIntakes />
              </LazyLoader>
            ),
            title: "Diploma Intakes",
          },
          {
            path: "/admin/diploma-timetable",
            element: (
              <LazyLoader>
                <AdminDiplomaTimetable />
              </LazyLoader>
            ),
            title: "Diploma Timetable",
          },
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.MEDIA_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/admin/blog-posts",
            element: (
              <LazyLoader>
                <AdminBlogPosts />
              </LazyLoader>
            ),
            title: "Blog Posts",
          },
          {
            path: "/admin/blog-posts/create",
            element: (
              <LazyLoader>
                <EditBlogPost />
              </LazyLoader>
            ),
            title: "Create Blog Post",
          },
          {
            path: "/admin/blog-posts/edit/:id",
            element: (
              <LazyLoader>
                <EditBlogPost />
              </LazyLoader>
            ),
            title: "Edit Blog Post",
          },
          {
            path: "/admin/newsletters",
            element: (
              <LazyLoader>
                <AdminNewsletters />
              </LazyLoader>
            ),
            title: "Newsletters",
          },
          {
            path: "/admin/newsletters/create",
            element: (
              <LazyLoader>
                <EditNewsletter />
              </LazyLoader>
            ),
            title: "Create Newsletter",
          },
          {
            path: "/admin/newsletters/edit/:id",
            element: (
              <LazyLoader>
                <EditNewsletter />
              </LazyLoader>
            ),
            title: "Edit Newsletter",
          },
          {
            path: "/admin/shop-items",
            element: (
              <LazyLoader>
                <AdminShopItems />
              </LazyLoader>
            ),
            title: "Shop Items",
          },
          {
            path: "/admin/shop-items/create",
            element: (
              <LazyLoader>
                <EditShopItem />
              </LazyLoader>
            ),
            title: "Create Shop Item",
          },
          {
            path: "/admin/shop-items/edit/:id",
            element: (
              <LazyLoader>
                <EditShopItem />
              </LazyLoader>
            ),
            title: "Edit Shop Item",
          },
          {
            path: "/admin/art-works",
            element: (
              <LazyLoader>
                <AdminArtWorks />
              </LazyLoader>
            ),
            title: "Art Works",
          },
          {
            path: "/admin/art-works/create",
            element: (
              <LazyLoader>
                <EditArtWork />
              </LazyLoader>
            ),
            title: "Create Art Work",
          },
          {
            path: "/admin/art-works/edit/:id",
            element: (
              <LazyLoader>
                <EditArtWork />
              </LazyLoader>
            ),
            title: "Edit Art Work",
          },
          {
            path: "/admin/student-of-the-week",
            element: (
              <LazyLoader>
                <AdminStudentOfTheWeek />
              </LazyLoader>
            ),
            title: "Student of the Week",
          },
          {
            path: "/admin/student-of-the-week/create",
            element: (
              <LazyLoader>
                <EditStudentOfTheWeek />
              </LazyLoader>
            ),
            title: "Add Student of the Week",
          },
          {
            path: "/admin/student-of-the-week/edit/:id",
            element: (
              <LazyLoader>
                <EditStudentOfTheWeek />
              </LazyLoader>
            ),
            title: "Edit Student of the Week",
          },
          {
            path: "/admin/latest-videos",
            element: (
              <LazyLoader>
                <AdminLatestVideos />
              </LazyLoader>
            ),
            title: "Latest Videos",
          },
        ],
      },
    ],
  },
  {
    element: <Protected roles={[ROLES.ACADEMIC_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/acmanager/session-status/:studentId",
            element: <LazyLoader><AddSessionStatus /></LazyLoader>,
            title: "Add Session Status"
          },
          {
            path: "/academic-manager/activities/student/:id",
            element: <LazyLoader><Activities /></LazyLoader>,
            title: "Activities",
          },
          {
            path: "/academic-manager/student-syllabus",
            element: <LazyLoader><StudentSyllabus /></LazyLoader>,
            title: "Student Syllabus",
          },
          {
            path: "/academic-manager/courses",
            element: (
              <LazyLoader>
                <AdminCourses />
              </LazyLoader>
            ),
            title: "Courses",
          },
          {
            path: "/academic-manager/diploma-courses",
            element: (
              <LazyLoader>
                <AdminDiplomaCourses />
              </LazyLoader>
            ),
            title: "Diploma Courses",
          },
          {
            path: "/academic-manager/diploma-batches",
            element: (
              <LazyLoader>
                <AdminDiplomaBatches />
              </LazyLoader>
            ),
            title: "Diploma Batches",
          },
          {
            path: "/academic-manager/diploma-intakes",
            element: (
              <LazyLoader>
                <AdminDiplomaIntakes />
              </LazyLoader>
            ),
            title: "Diploma Intakes",
          },
          {
            path: "/academic-manager/diploma-timetable",
            element: (
              <LazyLoader>
                <AdminDiplomaTimetable />
              </LazyLoader>
            ),
            title: "Diploma Timetable",
          },
        ],
      },

    ],
  },
];
