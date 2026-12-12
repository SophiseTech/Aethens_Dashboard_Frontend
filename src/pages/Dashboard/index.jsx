import Title from '@components/layouts/Title';
import userStore from '@stores/UserStore';
import useMediaQuery, { DESKTOP_QUERY } from '@hooks/useMediaQuery';
import { ROLES, SELF_ATTENDANCE_ROLES } from '@utils/constants';
import { Flex, Spin } from 'antd';
import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import ConvocationPopup from '@components/ConvocationPopup'; // convocation: temporary, remove after Dec 6
// ✅ Define lazy imports ONCE here. Every role dashboard is lazy — a static import
// here would pull its dependencies (e.g. the 564 KB charts chunk) in before the
// current role's dashboard can start loading.
const AcademicManager = lazy(() => import('@pages/Dashboard/AcademicManager'));
const Student = lazy(() => import('@pages/Dashboard/Student'));
const Manager = lazy(() => import('@pages/Dashboard/Manager'));
const Admin = lazy(() => import('@pages/Dashboard/Admin'));
const MediaManager = lazy(() => import('@pages/Dashboard/MediaManager'));
const Faculty = lazy(() => import('@pages/Dashboard/Faculty'));
const MyCalendarWidget = lazy(() => import('@pages/Dashboard/Components/MyCalendarWidget'));

function Dashboard() {
  const { user } = userStore();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  // Matches the "Home" tab students see below the desktop breakpoint.
  const title = user.role === ROLES.STUDENT && !isDesktop ? "Home" : "Dashboard";
  // Personal calendar for every staff role except admin (and roles redirected away below).
  // Faculty get it on their own dashboard (Faculty.jsx), so it isn't shown twice.
  const showMyCalendar = SELF_ATTENDANCE_ROLES.includes(user.role)
    && ![ROLES.MEDIA_MANAGER, ROLES.PURCHASE_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.FACULTY, ROLES.HR].includes(user.role);

  const renderDashboard = () => {
    switch (user.role) {
      case ROLES.STUDENT:
        return <Student />;
      case ROLES.MANAGER:
        return <Manager />;
      case ROLES.ADMIN:
        return <Admin />;
      case ROLES.FACULTY:
        return <Faculty />;
      case ROLES.OPERATIONS_MANAGER:
        return <Admin />;
      case ROLES.ACADEMIC_MANAGER:
        return <AcademicManager />;
      case ROLES.MEDIA_MANAGER:
        return <MediaManager />;
      case ROLES.PURCHASE_MANAGER:
        return <Navigate to="/purchase-manager/inventory" replace />;
      case ROLES.SALES_EXECUTIVE:
        return <Navigate to="/manager/enquiries" replace />;
      case ROLES.HR:
        return <Navigate to="/admin/faculty-attendance" replace />;
      default:
        return <p>404</p>;
    }
  };

  return (
    <Title title={title}>
      <ConvocationPopup /> {/* convocation: temporary, remove after Dec 6 */}
      <Suspense fallback={<Spin />}>
        <Flex vertical gap={20}>
          {showMyCalendar && <MyCalendarWidget />}
          {renderDashboard()}
        </Flex>
      </Suspense>
    </Title>
  );
}

export default Dashboard;
