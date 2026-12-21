import Dashboard from "../pages/Dashboard/Dashboard";
import RouteError from "../pages/RouteError";
import Login from "../pages/Login/Login";
import OtpVerification from "../pages/Login/OtpVerification";
import UserManagement from "../pages/UserManagement/UserManagement";
import bookingAndEnquiryRoute from "./BookingAndEnquiry/bookingAndEnquiryRoute";
import coursesRoute from "./Courses/coursesRoute";
import productRoutes from "./Products/productRoutes";
import projectClientRoutes from "./ProjectClient/projectClientRoutes";
import ServiceRoute from "./Service/ServiceRoutes";
import studentRoute from "./Students/studentRoute";
import webSettingsRoute from "./WebSettings/webSettingsRoute";
import { ProtectedLayout } from "./ProtectedLayout";
import ViewUser from "../pages/UserManagement/ViewUser";
import AddUser from "../pages/UserManagement/Users/AddUser";
import Roles from "../pages/Roles/Roles";
import AddRole from "../pages/Roles/AddRole";
import Profile from "../pages/Profile/Profile";
import Calendar from "../pages/Calendar/Calendar";
import Tasks from "../pages/Tasks/Tasks";
import Notifications from "../pages/Notifications/Notifications";
import RpcBatches from "../pages/RpcBatches/RpcBatches";
import Rptos from "../pages/RpcBatches/Rptos";
import CourseBatches from "../pages/CourseBatches/CourseBatches";
import mobileUsersRoute from "./MobileUsers/mobileUsersRoute";
import testRoutes from "./TestPage/testRoutes";
import PushNotifications from "../pages/PushNotifications/Notifications";
import NotificationRules from "../pages/PushNotifications/NotificationRules";
import MyAssignedTasks from "../pages/Tasks/MyAssignedTasks";
import Jobs from "../pages/Jobs/Jobs";
import JobCategories from "../pages/Jobs/JobCategories";
import AdminRepairRequests from "../pages/Jobs/AdminRepairRequests";
import AdminBusinessEnquiries from "../pages/Jobs/AdminBusinessEnquiries";
import CouponsPage from "../pages/coupons/CouponsPage";
import Pilots from "../pages/Pilots/Pilots";
import AdminEventsPage from "../pages/events/AdminEventsPage";


const mainRoute = [
  {
    path: "/login",
    Component: Login,
    ErrorBoundary: RouteError
  },
  {
    path: "/verify-otp",
    Component: OtpVerification,
    ErrorBoundary: RouteError
  },
  {
    path: "/admin-dashboard",
    Component: ProtectedLayout,
    ErrorBoundary: RouteError,
    children: [
        {
            index:true,
            Component:Dashboard
        },
        {
            path:"dashboard",
            Component:Dashboard
        },
        {
          path:"profile",
          Component:Profile
        },
        ...ServiceRoute,
        ...coursesRoute,
        ...bookingAndEnquiryRoute,
        ...productRoutes,
        ...studentRoute,
        {
          path:"rpc_batches",
          Component:RpcBatches
        },
        {
          path:"rptos",
          Component:Rptos
        },
        {
          path:"course_batches",
          Component:CourseBatches
        },
       ...projectClientRoutes,
        {
          path:"user_management",
          Component:UserManagement
        },
        {
          path:"user_management/view_user/:id",
          Component:ViewUser
        },
        {
          path:"user_management/add_user",
          Component:AddUser
        },
        {
          path:"user_management/edit_user/:id",
          Component:AddUser
        },
        ...webSettingsRoute,
        {
          path:"roles",
          Component:Roles
        },
        {
          path:"roles/add_role",
          Component:AddRole
        },
        {
          path:"roles/edit_role/:id",
          Component:AddRole
        },
        {
          path:"calendar",
          Component:Calendar
        },
        {
          path:"tasks",
          Component:Tasks
        },
        {
          path:"notifications",
          Component:Notifications
        },
        ...mobileUsersRoute,
        ...testRoutes,
        {
          path:"push-notification",
          Component:PushNotifications
        },
        {
          path:"notification-rules",
          Component:NotificationRules
        },
        {
          path:"my-assigned-tasks",
          Component:MyAssignedTasks
        },
        {
          path:"create-jobs",
          Component:Jobs
        },
        {
          path:"job-categories",
          Component:JobCategories
        },
        {
          path:"drone-repair-requests",
          Component:AdminRepairRequests
        },
        {
          path:"business-requests",
          Component:AdminBusinessEnquiries
        },
        {
          path:"coupons",
          Component:CouponsPage
        },
        {
          path:"pilots",
          Component:Pilots
        },
        {
          path:"mobile_app_events",
          Component:AdminEventsPage
        }
        
    ],
  },
  {
    path: "*",
    Component: RouteError,
  },
  {
    path: "/",
    Component: () => {
      // Redirect root to login
      window.location.href = "/login";
      return null;
    }
  }
];



export default mainRoute;