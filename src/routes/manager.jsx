import Protected from "@components/layouts/Protected";
import PermissionGate from "@components/layouts/PermissionGate";
import SidebarLayout from "@components/layouts/Sidebar";
import FinalProjectPage from "@pages/FinalProject";
import { ROLES } from "@utils/constants";
import { Spin } from "antd";
import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import PropTypes from "prop-types";

const Students = lazy(() => import("@pages/Students"))
const DiplomaStudents = lazy(() => import("@pages/DiplomaStudents"))
const Enquiries = lazy(() => import("@pages/Enquiries"))
const Targets = lazy(() => import("@pages/Targets"))
const Wallets = lazy(() => import("@pages/Wallets/index.jsx"))
const Remarks = lazy(() => import("@pages/Remarks/index.jsx"))
const EnquirySlots = lazy(() => import("@pages/EnquirySlots"))
const Bills = lazy(() => import("@pages/Bills"));
const BillDetails = lazy(() => import("@pages/Bills/Components/BillDetails"));
const Inventory = lazy(() => import("@pages/Inventory"));
const InventoryItems = lazy(() => import("@pages/InventoryItems"));
const Audits = lazy(() => import("@pages/Audits"));
const ManagerFacultyDevelopmentProgram = lazy(() => import("@pages/FacultyDevelopmentProgram/Manager"));
const ManagerFacultyTraining = lazy(() => import("@pages/FacultyTraining/Manager"));
const ManagerMaterials = lazy(() => import("@pages/ManagerMaterials"));
const FacultyAttendance = lazy(() => import("@pages/Attendance/FacultyAttendance"))
const DiplomaAttendance = lazy(() => import("@pages/Attendance/DiplomaAttendance"))
const AddSessionStatus = lazy(() => import("@pages/Students/AddSessionStatus"))
const ManagerSlots = lazy(() => import("@pages/Slots/ManagerSlots"))
const ManagerCourseHistory = lazy(() => import("@pages/CourseHistory/ManagerCourseHistory"))
const ManagerAnnouncementPage = lazy(() => import("@pages/Announcement/ManagerAnnouncement"))
const WhatsAppCampaigns = lazy(() => import("@pages/WhatsAppCampaigns"))
const WhatsAppInbox = lazy(() => import("@pages/WhatsAppInbox"))
const WhatsAppQuickReplies = lazy(() => import("@pages/WhatsAppQuickReplies"))
const EnquiryDocumentSets = lazy(() => import("@pages/EnquiryDocumentSets"))
const Notifications = lazy(() => import("@pages/Notifications/Notifications"))
const ReviewSubmission = lazy(() => import("@pages/FinalProject/ReviewSubmission"))
const StudentProjectDetails = lazy(() => import("@pages/FinalProject/StudentProjectDetails"))
const PhaseDetails = lazy(() => import("@pages/FinalProject/PhaseDetails"))
const FinalProjectStudentView = lazy(() => import("@pages/FinalProject/Components/FinalProjectStudentView"))
const Tasks = lazy(() => import("@pages/Tasks"))
const Holidays = lazy(() => import("@pages/Holidays"))
const AttendanceRegister = lazy(() => import("@pages/AttendanceRegister"))
const SyllabusGallery = lazy(() => import("@pages/SyllabusGallery"))
const Expenses = lazy(() => import("@pages/Expenses"))
const Ledgers = lazy(() => import("@pages/Ledgers"))
const DiplomaPreRegistrationManager = lazy(() => import("@pages/DiplomaPreRegistration/Manager"))
const Reports = lazy(() => import("@pages/Reports"))
const FinancialReports = lazy(() => import("@pages/Reports/Financial"))
const StudentReports = lazy(() => import("@pages/Reports/Students"))
const GstStudentReports = lazy(() => import("@pages/Reports/GstStudents"))
const StaffItemReports = lazy(() => import("@pages/Reports/StaffItems"))
const StaffDirectory = lazy(() => import("@pages/admin/Users"))
const PaymentReconciliation = lazy(() => import("@pages/PaymentReconciliation"))
const PaymentStatementDetails = lazy(() => import("@pages/PaymentReconciliation/StatementDetails"))

// `stableKey` opts a route out of the pathname-keyed Suspense. Parent routes that
// own an <Outlet> must set it, otherwise opening a child route (e.g. /bills/:id)
// changes location.pathname, remounts this Suspense, and tears down the parent page.
export const LazyLoader = ({ element, stableKey = false }) => {
  const location = useLocation();
  return (<Suspense
    fallback={
      <div className="w-full h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    }
    key={stableKey ? "static" : location.pathname}
  >
    {element}
  </Suspense>)
};


export const managerRoutes = [
  // Enquiry / sales pages. Access is per page from the server's permission map
  // (server/lib/rbac.js) — add a role there, not here.
  {
    element: <Protected />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/manager/enquiries",
            element: <PermissionGate action="enquiry:view"><LazyLoader element={<Enquiries />} /></PermissionGate>,
            title: "Enquiries"
          },
          {
            path: "/manager/enquiry-slots",
            element: <PermissionGate action="enquiry:demo_view"><LazyLoader element={<EnquirySlots />} /></PermissionGate>,
            title: "Enquiry Slots"
          },
          {
            path: "/manager/targets",
            element: <PermissionGate action="target:view"><LazyLoader element={<Targets />} /></PermissionGate>,
            title: "Targets"
          },
          {
            path: "/manager/tasks",
            element: <PermissionGate action="task:view"><LazyLoader element={<Tasks />} /></PermissionGate>,
            title: "Tasks",
          },
        ]
      }
    ]
  },
  {
    element: <Protected roles={[ROLES.MANAGER, ROLES.ADMIN, ROLES.OPERATIONS_MANAGER, ROLES.ACADEMIC_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/manager/students",
            element: <LazyLoader element={<Students />} />,
            title: "Students"
          },
          {
            path: "/manager/diploma-students",
            element: <LazyLoader element={<DiplomaStudents />} />,
            title: "Diploma Students"
          },
          {
            path: "/manager/wallets/s/:studentId",
            element: <LazyLoader element={<Wallets />} />,
            title: "Wallets"
          },
          {
            path: "/manager/remarks/s/:studentId",
            element: <LazyLoader element={<Remarks />} />,
            title: "Remarks"
          },
          {
            path: "/manager/inventory",
            element: <LazyLoader element={<Inventory />} />,
            title: "Inventory"
          },
          {
            path: "/manager/inventory-items",
            element: <LazyLoader element={<InventoryItems />} />,
            title: "Inventory Items"
          },
          {
            path: "/manager/audits",
            element: <LazyLoader element={<Audits />} />,
            title: "Audits"
          },
          {
            path: "/manager/materials",
            element: <LazyLoader element={<ManagerMaterials />} />,
            title: "Materials"
          },
          {
            path: "/manager/courseHistory/:studentId",
            element: <LazyLoader element={<ManagerCourseHistory />} />,
            title: "Materials"
          },
          {
            path: "/manager/faculty-development-program",
            element: <LazyLoader element={<ManagerFacultyDevelopmentProgram />} />,
            title: "Materials"
          },
          {
            path: "/manager/ftp",
            element: <LazyLoader element={<ManagerFacultyTraining />} />,
            title: "Faculty Training"
          },
          {
            path: "/manager/bills",
            element: <LazyLoader stableKey element={<Bills />} />,
            title: "Bills",
            children: [
              {
                path: ":id",
                element: <LazyLoader element={<BillDetails />} />,
                title: "Bills"
              },
            ]
          },
          {
            path: "/manager/attendance/:id/c/:course_id",
            element: (
              <LazyLoader element={<FacultyAttendance />} />
            ),
            title: "Attendance",
          },
          {
            path: "/manager/diploma-attendance/:id",
            element: (
              <LazyLoader element={<DiplomaAttendance />} />
            ),
            title: "Diploma Attendance",
          },
          {
            path: "/manager/session-status/:studentId",
            element: (
              <LazyLoader element={<AddSessionStatus />} />
            ),
            title: "Add Session Status",
          },
          {
            path: "/manager/slots",
            element: (
              <LazyLoader element={<ManagerSlots />} />
            ),
            title: "Slots",
          },
          {
            path: "/manager/announcements",
            element: (
              <LazyLoader element={<ManagerAnnouncementPage />} />
            ),
            title: "Slots",
          },
          {
            path: "/manager/whatsapp-campaigns",
            element: (
              <LazyLoader element={<WhatsAppCampaigns />} />
            ),
            title: "WhatsApp Campaigns",
          },
          {
            path: "/manager/whatsapp-inbox",
            element: (
              <LazyLoader element={<WhatsAppInbox />} />
            ),
            title: "WhatsApp Inbox",
          },
          {
            path: "/manager/whatsapp-quick-replies",
            element: (
              <LazyLoader element={<WhatsAppQuickReplies />} />
            ),
            title: "WhatsApp Quick Replies",
          },
          {
            path: "/manager/enquiry-document-sets",
            element: (
              <LazyLoader element={<EnquiryDocumentSets />} />
            ),
            title: "Enquiry Documents",
          },
          {
            path: "/manager/notifications",
            element: (
              <LazyLoader element={<Notifications />} />
            ),
            title: "Notifications",
          },
          {
            path: "/manager/holidays",
            element: <LazyLoader element={<Holidays />} />,
            title: "Holidays"
          },
          {
            path: "/manager/final-project",
            element: (
              <FinalProjectPage />
            ),
            title: "Slots",
          },
          {
            path: "/manager/final-project/submission/:submissionId",
            element: <LazyLoader element={<ReviewSubmission />} />,
            title: "Payslips"
          },
          {
            path: "/manager/final-project/:projectId/student/:studentId/phases",
            element: <LazyLoader element={<StudentProjectDetails />} />,
            title: "Payslips"
          },
          {
            path: "/manager/final-project/:projectId/student/:studentId/phase/:phaseId",
            element: (
              <LazyLoader element={<PhaseDetails />} />
            ),
            title: "Slots",
          },
          {
            path: "/manager/final-project/student/:studentId/details",
            element: <LazyLoader element={<FinalProjectStudentView />} />,
            title: "Slots",
          },
          {
            path: "/manager/attendance-register",
            element: <LazyLoader element={<AttendanceRegister />} />,
            title: "Attendance Register",
          },
          {
            path: "/admin/syllabus-gallery",
            element: <LazyLoader element={<SyllabusGallery />} />,
            title: "Syllabus Gallery",
          },
          {
            path: "/manager/expenses",
            element: <LazyLoader element={<Expenses />} />,
            title: "Expenses",
          },
          {
            path: "/manager/ledgers",
            element: <LazyLoader element={<Ledgers />} />,
            title: "Ledgers",
          },
          {
            path: "/manager/diploma-registrations",
            element: <LazyLoader element={<DiplomaPreRegistrationManager />} />,
            title: "Diploma Registrations",
          },
        ]
      }
    ]
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.OPERATIONS_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/manager/staff",
            element: <LazyLoader element={<StaffDirectory />} />,
            title: "Staff"
          },
          {
            path: "/manager/reports",
            element: <LazyLoader element={<Reports />} />,
            title: "Reports"
          },
          {
            path: "/manager/reports/financial",
            element: <LazyLoader element={<FinancialReports />} />,
            title: "Financial Reports"
          },
          {
            path: "/manager/reports/students",
            element: <LazyLoader element={<StudentReports />} />,
            title: "Student Reports"
          },
          {
            path: "/manager/reports/gst-students",
            element: <LazyLoader element={<GstStudentReports />} />,
            title: "GST Students"
          },
          {
            path: "/manager/reports/staff-items",
            element: <LazyLoader element={<StaffItemReports />} />,
            title: "Staff Item Reports"
          },
        ]
      }
    ]
  },
  {
    element: <Protected roles={[ROLES.ADMIN, ROLES.OPERATIONS_MANAGER]} />,
    children: [
      {
        element: <SidebarLayout />,
        children: [
          {
            path: "/manager/payment-reconciliation",
            element: <LazyLoader element={<PaymentReconciliation />} />,
            title: "Payment Reconciliation"
          },
          {
            path: "/manager/payment-reconciliation/:id",
            element: <LazyLoader element={<PaymentStatementDetails />} />,
            title: "Payment Statement"
          },
        ]
      }
    ]
  }
]

LazyLoader.propTypes = {
  element: PropTypes.element.isRequired,
};