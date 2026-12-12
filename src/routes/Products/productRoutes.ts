import Products from "../../pages/Products/Products";
import AddProduct from "../../pages/Products/ProductsMain/AddProduct";
import ProductsMain from "../../pages/Products/ProductsMain/ProductMain";
import ProductCategories from "../../pages/Products/ProductsMain/ProductCategories";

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
            }
        ]
    }
]

export default productRoutes;