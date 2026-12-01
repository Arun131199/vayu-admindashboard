import Exams from "../../pages/TestPages/pages/Exams/Exams";
import MainPage from "../../pages/TestPages/pages/MainPage";
import TestPage from "../../pages/TestPages/TestPage";
import Questions from "../../pages/TestPages/pages/Questions/Questions";
import Users from "../../pages/TestPages/pages/Users/Users";

const testRoutes = [
    {
        path: "test",
        Component: TestPage,
        children: [
            {
                Component: MainPage,
                children: [
                    {
                        index: true,
                        Component: Exams
                    },
                    {
                        path: "exams",
                        Component: Exams
                    },
                    {
                        path: "questions",
                        Component: Questions
                    },
                    {
                        path: "users",
                        Component: Users
                    }
                ]
            }
        ]
    }
];

export default testRoutes;