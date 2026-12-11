import CourseEnrollmentManagement from "../../component/CourseEnrollmentManagement";
import Courses from "../../pages/Courses/Courses";
import CourseDetails from "../../pages/Courses/details/CourseDetails";
import AddCourse from "../../pages/Courses/main/AddCourse";
import CourseCategories from "../../pages/Courses/main/CourseCategories";
import CoursesMain from "../../pages/Courses/main/CoursesMain";

const coursesRoute = [
    {
        path: "courses",
        Component: Courses,
        children: [
            {
                index: true,
                Component: CoursesMain
            },
            {
                path: "add-course",
                Component: AddCourse
            },
            {
                path: "edit-course/:courseId",
                Component: AddCourse
            },
            {
                path: ":courseId",
                Component: CourseDetails
            },
            {
                path: "course-enrollment-management",
                Component: CourseEnrollmentManagement,
            },

        ]
    },
    {
        path: "courses-categories",
        Component: CourseCategories
    }
]

export default coursesRoute;
