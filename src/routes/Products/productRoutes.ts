import Products from "../../pages/Products/Products";
import AddProduct from "../../pages/Products/ProductsMain/AddProduct";
import ProductsMain from "../../pages/Products/ProductsMain/ProductMain";
import ProductCategories from "../../pages/Products/ProductsMain/ProductCategories";
import ProductReviews from "../../pages/Products/ProductsMain/ProductReviews";
import ProductView from "../../pages/Products/ProductsMain/ProductView";

const productRoutes=[
    {
        path:"products",
        Component:Products,
        children:[
            {
                index:true,
                Component:ProductsMain
            },
            {
                path:"add-new-product",
                Component:AddProduct
            },
            {
                path:"edit-product/:id",
                Component:AddProduct
            },
            {
                path:"categories",
                Component:ProductCategories
            },
            {
                path:"reviews",
                Component:ProductReviews
            },
            {
                path:"view/:id",
                Component:ProductView
            }
        ]
    }
]

export default productRoutes;