import MobileUsersPage from "../../pages/MobileUsers/MobileUsersPage";
import MainPage from "../../pages/MobileUsers/Pages/MainPage";
import ViewPage from "../../pages/MobileUsers/Pages/ViewPage";

const mobileUsersRoute=[
    {
        path:"mobile-users",
        Component:MobileUsersPage,
        children:[
            {
                index:true,
                Component:MainPage
            },
            {
                path:"view/:id",
                Component:ViewPage
            }
        ]
    }
]

export default mobileUsersRoute;