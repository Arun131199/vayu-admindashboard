import {
  Bell,
  BellRing,
  BookOpenCheck,
  BriefcaseBusiness,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChartBarStacked,
  CircleUserRound,
  ClipboardList,
  FingerprintPattern,
  FolderKanban,
  GalleryThumbnails,
  GraduationCap,
  HandPlatter,
  House,
  LayoutDashboard,
  LayoutList,
  MessageCircleMore,
  Package,
  Plane,
  Scale,
  Settings,
  Shield,
  Sunset,
  TicketPercent,
  User2,
  Users,
  type LucideIcon,
  School,
} from "lucide-react";
import type { ComponentType } from "react";
import BookingAndEnquiry from "../pages/BookingAndEnquiry/BookingAndEnquiry";
import Dashboard from "../pages/Dashboard/Dashboard";
import Products from "../pages/Products/Products";
import ProjectAndClient from "../pages/ProjectAndClients/ProjectAndClients";
import Service from "../pages/Service/Service";
import ServiceCategories from "../pages/Service/ServiceCategories";
import Students from "../pages/Students/Students";
import UserManagement from "../pages/UserManagement/UserManagement";
import HomePage from "../pages/WebSettings/HomePage";
import NotificationSettings from "../pages/WebSettings/NotificationSettings";
import SecuritySettings from "../pages/WebSettings/SecuritySettings";
import Gallery from "../pages/WebSettings/Gallery";
import Testimonial from "../pages/WebSettings/Testimonial";
import Roles from "../pages/Roles/Roles";
import Calendar from "../pages/Calendar/Calendar";
import Tasks from "../pages/Tasks/Tasks";
import Notifications from "../pages/Notifications/Notifications";
import RpcBatches from "../pages/RpcBatches/RpcBatches";
import Rptos from "../pages/RpcBatches/Rptos";
import CourseBatches from "../pages/CourseBatches/CourseBatches";
import MobileUsersPage from "../pages/MobileUsers/MobileUsersPage";
import PushNotifications from "../pages/PushNotifications/Notifications";
import NotificationRules from "../pages/PushNotifications/NotificationRules";
import MyAssignedTasks from "../pages/Tasks/MyAssignedTasks";
import Jobs from "../pages/Jobs/Jobs";
import JobCategories from "../pages/Jobs/JobCategories";
import CourseCategories from "../pages/Courses/main/CourseCategories";
import CouponsPage from "../pages/coupons/CouponsPage";
import Pilots from "../pages/Pilots/Pilots";
import AdminEventsPage from "../pages/events/AdminEventsPage";

export type AppRouteItem = {
  name: string;
  path?: string;
  icon: LucideIcon;
  element?: ComponentType;
  moduleKey?: string;
  children?: AppRouteItem[];
};

export const routesConfig: AppRouteItem[] = [
  {
    name: "Dashboard",
    path: "dashboard",
    icon: LayoutDashboard,
    element: Dashboard,
    moduleKey: "DASHBOARD",
  },
  {
    name: "Service",
    path: "service",
    icon: HandPlatter,
    element: Service,
    moduleKey: "SERVICE",
  },
  {
    name: "Service Categories",
    path: "service/categories",
    icon: ChartBarStacked,
    element: ServiceCategories,
    moduleKey: "SERVICE",
  },
  {
    name: "Courses",
    path: "courses",
    icon: GraduationCap,
    element: BookingAndEnquiry,
    moduleKey: "COURSE",
  },
  {
    name:"Course Categories",
    path:"courses-categories",
    icon: GraduationCap,
    element:CourseCategories,
    moduleKey:"COURSE",
  },
  {
    name: "Booking & Enquiry",
    path: "booking_enquiry",
    icon: CalendarDays,
    element: BookingAndEnquiry,
    moduleKey: "ORDER",
  },
  {
    name: "Pilots",
    path: "pilots",
    icon: Plane,
    element: Pilots,
    moduleKey: "SERVICE_ENROLLMENT",
  },
  {
    name: "Products",
    path: "products",
    icon: Package,
    element: Products,
    moduleKey: "PRODUCT",
  },
  {
    name: "Students",
    path: "students",
    icon: User2,
    element: Students,
    moduleKey: "STUDENT",
  },
  {
    name: "RPTOs",
    path: "rptos",
    icon: School,
    element: Rptos,
    moduleKey: "RPC",
  },
  {
    name: "RPC Batches",
    path: "rpc_batches",
    icon: CalendarClock,
    element: RpcBatches,
    moduleKey: "RPC",
  },
  {
    name: "Course Batches",
    path: "course_batches",
    icon: CalendarCheck,
    element: CourseBatches,
    moduleKey: "COURSE_ENROLLMENT",
  },
  {
    name: "Project & Clients",
    path: "project_and_clients",
    icon: FolderKanban,
    element: ProjectAndClient,
    moduleKey: "PROJECT",
  },
  {
    name: "App Events",
    path: "mobile_app_events",
    icon: Sunset,
    element: AdminEventsPage,
    moduleKey: "EVENT",
  },
  {
    name: "Mobile Users",
    path: "mobile-users",
    icon: CircleUserRound,
    element: MobileUsersPage,
    moduleKey: "USER",
  },
  {
    name:"Coupons",
    path:"coupons",
    icon:TicketPercent,
    element:CouponsPage,
    moduleKey:"COUPONS"
  },
  {
    name: "Test",
    path: "test",
    icon: BookOpenCheck,
    element: BookingAndEnquiry,
    moduleKey: "MOBILE_TEST",
  },
  {
    name: "Jobs",
    path: "create-jobs",
    icon: BriefcaseBusiness,
    element: Jobs,
    moduleKey: "JOB",
  },
  {
    name: "Job Categories",
    path: "job-categories",
    icon: BriefcaseBusiness,
    element: JobCategories,
    moduleKey: "JOB",
  },
  {
    name: "Push Notification",
    path: "push-notification",
    icon: BellRing,
    element: PushNotifications,
    moduleKey: "NOTIFICATION",
  },
  {
    name: "Notification Rules",
    path: "notification-rules",
    icon: Scale,
    element: NotificationRules,
    moduleKey: "NOTIFICATION",
  },
  {
    name: "User Management",
    path: "user_management",
    icon: Users,
    element: UserManagement,
    moduleKey: "COMPANY_USER",
  },
  {
    name: "Roles",
    path: "roles",
    icon: Shield,
    element: Roles,
    moduleKey: "ROLE",
  },
  {
    name: "Calendar",
    path: "calendar",
    icon: CalendarDays,
    element: Calendar,
    moduleKey: "CALENDAR",
  },
  {
    name: "Notifications",
    path: "notifications",
    icon: Bell,
    element: Notifications,
    moduleKey: "NOTIFICATION",
  },
  {
    name: "Tasks & Follow-ups",
    icon: ClipboardList,
    children: [
      {
        name: "Create Task",
        path: "tasks",
        icon: LayoutList,
        element: Tasks,
        moduleKey: "TASK",
      },
      {
        name: "My Assigned Tasks",
        path: "my-assigned-tasks",
        icon: LayoutList,
        element: MyAssignedTasks,
        moduleKey: "ASSIGNED_TASK",
      }, 
    ],
  },
  {
    name: "Web Settings",
    path: "web-settings",
    icon: Settings,
    moduleKey: "WEB_SETTINGS",
    children: [
      {
        name: "Home Page",
        path: "web-settings/home",
        element: HomePage,
        icon: House,
        moduleKey: "WEB_SETTINGS",
      },
      {
        name: "Notification",
        path: "web-settings/notification",
        element: NotificationSettings,
        icon: Bell,
        moduleKey: "WEB_SETTINGS",
      },
      {
        name: "Security",
        path: "web-settings/security",
        element: SecuritySettings,
        icon: FingerprintPattern,
        moduleKey: "WEB_SETTINGS",
      },
      {
        name: "Gallery",
        path: "web-settings/gallery",
        element: Gallery,
        icon: GalleryThumbnails,
        moduleKey: "WEB_SETTINGS",
      },
      {
        name: "Testimonial",
        path: "web-settings/testimonials",
        element: Testimonial,
        icon: MessageCircleMore,
        moduleKey: "WEB_SETTINGS",
      },
    ],
  },
];