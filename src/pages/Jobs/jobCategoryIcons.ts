import {
    Briefcase, Building2, Clock, Code, FileText, GraduationCap, Globe, House, Plane, Star, Users, Wrench,
    type LucideIcon,
} from "lucide-react";

/** key = Ionicons name saved in the backend and drawn by the customer app. */
export const JOB_CATEGORY_ICONS: { key: string; label: string; Icon: LucideIcon }[] = [
    { key: "briefcase-outline", label: "Job", Icon: Briefcase },
    { key: "school-outline", label: "Internship", Icon: GraduationCap },
    { key: "time-outline", label: "Part-time", Icon: Clock },
    { key: "document-text-outline", label: "Contract", Icon: FileText },
    { key: "home-outline", label: "Remote", Icon: House },
    { key: "airplane-outline", label: "Pilot", Icon: Plane },
    { key: "construct-outline", label: "Technician", Icon: Wrench },
    { key: "code-slash-outline", label: "Software", Icon: Code },
    { key: "business-outline", label: "Office", Icon: Building2 },
    { key: "people-outline", label: "Team", Icon: Users },
    { key: "globe-outline", label: "Field", Icon: Globe },
    { key: "star-outline", label: "Featured", Icon: Star },
];

export const DEFAULT_JOB_CATEGORY_ICON = JOB_CATEGORY_ICONS[0];
