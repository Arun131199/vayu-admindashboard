import { reportLoadError } from "../../../utils/friendlyError";
import { Plus, Search, ShoppingCart, Calculator, Package, AlertTriangle, TrendingDown, Tags, MessageSquare } from "lucide-react";
import Button from "../../../component/Buttons/Button";
import ProductCard from "../../../component/Cards/ProductCard";
import { useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmationPopup from "../../../component/Popup/ConfirmationPopup";
import StatusCard from "../../../component/Cards/StatusCard";
import {
    getAllProducts,
    getArchivedProducts,
    deleteProduct,
    deleteProductPermanently,
    restoreProduct,
    getProductStats,
    type ProductRow,
    type ProductStats,
    type OdooProductStock,
    getOdooProducts,
} from "../../../service/productApi";
import { useAuth } from "../../../context/AuthContext";
import OdooStockTable from "../../../component/Table/OdooStockTable";
import { getProductCategories } from "../../../service/productCategoryApi";
import { confirmDialog } from "../../../component/Popup/confirmDialog";
import { toast } from "sonner";
import { errorText } from "../../../utils/friendlyError";

export default function ProductsMain() {
    const navigate = useNavigate();
    const location = useLocation();
    const { permissions } = useAuth();
    // The product page sends people back to the archive after a permanent delete
    const [dataMode, setDataMode] = useState<"live" | "archived">(location.state?.archived ? "archived" : "live");

    const canWrite = permissions?.includes("PRODUCT_WRITE");
    const canUpdate = permissions?.includes("PRODUCT_UPDATE");
    const canDelete = permissions?.includes("PRODUCT_DELETE");

    const [openConfirmation, setOpenConfirmation] = useState(false);
    const [openSuccess, setOpenSuccess] = useState(false);
    const [archiving, setArchiving] = useState(false);
    const [targetProduct, setTargetProduct] = useState<ProductRow | null>(null);
    const [getSearchTerm, setSearchTerm] = useState("");
    const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});

    // Product card la "AGRI_DRONES" badhila "Agri Drones" kaatta
    const loadCategoryNames = useCallback(async () => {
        try {
            const list = await getProductCategories(true);
            setCategoryNames(Object.fromEntries(list.map((c) => [c.code, c.name])));
        } catch {
            setCategoryNames({});
        }
    }, []);

    useEffect(() => {
        loadCategoryNames();
    }, [loadCategoryNames]);

    const [odooProducts, setOdooProducts] = useState<OdooProductStock[]>([]);
    const [odooStockLoading, setOdooStockLoading] = useState(false);
    const [odooStockError, setOdooStockError] = useState<string | null>(null);

    const [products, setProducts] = useState<ProductRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [stats, setStats] = useState<ProductStats>({
        totalProducts: 0,
        activeProducts: 0,
        outOfStock: 0,
        lowStock: 0,
    });
    const [statsLoading, setStatsLoading] = useState(false);

    const statusData = useMemo(() => [
        { id: 1, title: "Total Products", value: String(stats.totalProducts), icon: Calculator },
        { id: 2, title: "Active Products", value: String(stats.activeProducts), icon: Package },
        { id: 3, title: "Out of Stock", value: String(stats.outOfStock), icon: AlertTriangle },
        { id: 4, title: "Low Stock", value: String(stats.lowStock), icon: TrendingDown }
    ], [stats]);

    const loadStats = useCallback(async () => {
        setStatsLoading(true);
        try {
            const data = await getProductStats();
            setStats(data);
        } catch (err) {
            reportLoadError(err, "The summary counts could not be loaded. Please refresh and try again");
        } finally {
            setStatsLoading(false);
        }
    }, []);

    const loadProducts = useCallback(async (mode: "live" | "archived") => {
        setLoading(true);
        setError(null);
        try {
            const data = mode === "live" ? await getAllProducts() : await getArchivedProducts();
            setProducts(data);
        } catch (err) {
            console.error(err);
            setError(mode === "live" ? "Failed to load products" : "Failed to load archived products");
        } finally {
            setLoading(false);
        }
    }, []);

    const loadOdooStock = useCallback(async () => {
        setOdooStockLoading(true);
        setOdooStockError(null);

        try {
            const data = await getOdooProducts();
            setOdooProducts(data);
        } catch (err) {
            console.error("Failed to load Odoo stock:", err);
            setOdooStockError("Failed to load Odoo stock");
        } finally {
            setOdooStockLoading(false);
        }
    }, []);

    useEffect(() => {
        loadOdooStock();
    }, [loadOdooStock]);

    useEffect(() => {
        loadProducts(dataMode);
        if (dataMode === "live") loadStats();
    }, [dataMode, loadProducts, loadStats]);

    const filteredProducts = products.filter((p) =>
        p.productName.toLowerCase().includes(getSearchTerm.toLowerCase()) ||
        (categoryNames[p.category] ?? p.category ?? "").toLowerCase().includes(getSearchTerm.toLowerCase())
    );

    // The popup keeps its spinner until the product list has been refreshed
    const handleDeleteConfirm = async () => {
        if (!targetProduct || archiving) return;
        setArchiving(true);
        try {
            await deleteProduct(targetProduct.id);
            await Promise.all([loadProducts("live"), loadStats()]);
            setOpenConfirmation(false);
            setOpenSuccess(true);
        } catch (err) {
            toast.error(errorText(err, "Could not archive the product"));
        } finally {
            setArchiving(false);
        }
    };

    const handleRestore = async (product: ProductRow) => {
        try {
            const ok = await confirmDialog({
                title: "Restore?",
                message: `Restore "${product.productName}" back to live products?`,
                type: "info",
                confirmText: "Restore",
                action: async () => {
                    await restoreProduct(product.id);
                    await loadProducts("archived");
                },
            });
            if (ok) toast.success(`"${product.productName}" restored`);
        } catch (err) {
            toast.error(errorText(err, "Could not restore the product"));
        }
    };

    const handleDeleteForever = async (product: ProductRow) => {
        try {
            const ok = await confirmDialog({
                title: "Delete permanently?",
                message: `"${product.productName}" will be deleted for good, with its photos, video and reviews. This cannot be undone.`,
                type: "danger",
                confirmText: "Delete permanently",
                action: async () => {
                    await deleteProductPermanently(product.id);
                    await loadProducts("archived");
                },
            });
            if (ok) toast.success(`"${product.productName}" deleted permanently`);
        } catch (err) {
            toast.error(errorText(err, "Could not delete the product"));
        }
    };

    useEffect(() => {
        loadOdooStock();

        const intervalId = window.setInterval(() => {
            loadOdooStock();
        }, 30_000);

        return () => {
            window.clearInterval(intervalId);
        };
    }, [loadOdooStock]);


    return (
        <main className="space-y-8">
            <section className="flex items-center justify-between">
                <div>
                    <p className="dark:text-white text-lg font-semibold">
                        {dataMode === "live" ? "Products" : "Archived Products"}
                    </p>
                    <p className="dark:text-white">
                        {dataMode === "live"
                            ? "Manage your drone products and inventory"
                            : "Products hidden from customers. Restore them, or delete them for good"}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {dataMode === "live" ? (
                        <Button
                            buttonText="Show Archive"
                            varient="secondary"
                            onClick={() => setDataMode("archived")}
                        />
                    ) : (
                        <Button
                            buttonText="Back to Products"
                            varient="secondary"
                            onClick={() => setDataMode("live")}
                        />
                    )}
                    {dataMode === "live" && (
                        <Button
                            buttonText="Reviews"
                            icon={MessageSquare}
                            varient="secondary"
                            onClick={() => navigate("reviews")}
                        />
                    )}
                    {dataMode === "live" && (canWrite || canUpdate) && (
                        <Button
                            buttonText="Categories"
                            icon={Tags}
                            varient="secondary"
                            onClick={() => navigate("categories")}
                        />
                    )}
                    {dataMode === "live" && canWrite && (
                        <Button
                            buttonText="Add New Product"
                            icon={Plus}
                            varient="primary"
                            onClick={() => navigate("add-new-product")}
                        />
                    )}
                </div>
            </section>

            {error && <p className="text-red-500">{error}</p>}

            {dataMode === "live" && (
                <section>
                    <StatusCard data={statusData} gridcount={4} loading={statsLoading} />
                </section>
            )}

            <section>
                <div className="relative w-full max-w-sm">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                        <Search className="text-gray-500 dark:text-gray-400" size={20} />
                    </div>
                    <input
                        type="text"
                        placeholder="Search products..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg
                        bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500
                        dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 
                        dark:focus:ring-yellow-600"
                        value={getSearchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </section>

            <section>
                {loading ? (
                    <p className="text-gray-500 dark:text-gray-400">Loading products...</p>
                ) : filteredProducts.length > 0 ? (
                    <ProductCard

                        data={filteredProducts.map((p) => {
                            const odooProduct = odooProducts.find(
                                (op) => p.odooProductId != null && op.id === p.odooProductId
                            );

                            const currentStock =
                                odooProduct?.qty_available ?? p.stock;

                            return {
                                id: p.id,
                                type: categoryNames[p.category] ?? p.category,
                                modelName: odooProduct?.name ?? p.productName,
                                price: `₹${p.price.toLocaleString("en-IN")}`,
                                stock: currentStock,
                                status:
                                    currentStock === 0
                                        ? "Out of Stock"
                                        : currentStock < 10
                                            ? "Low Stock"
                                            : "In Stock",
                                imageUrl: p.mainImage ?? "",
                            };
                        })}


                        onClickView={(id) => navigate(`view/${id}`)}
                        editMode={dataMode === "archived" ? "restore" : "edit"}
                        deleteLabel={dataMode === "archived" ? "Delete permanently" : "Archive"}
                        onClickDelete={dataMode === "live" && canDelete ? (id) => {
                            const p = products.find((prod) => prod.id === Number(id));
                            if (p) {
                                setTargetProduct(p);
                                setOpenConfirmation(true);
                            }
                        } : dataMode === "archived" && canDelete ? (id) => {
                            const p = products.find((prod) => prod.id === Number(id));
                            if (p) handleDeleteForever(p);
                        } : undefined}

                        onClickEdit={dataMode === "live" && canUpdate ? (id) => {
                            const p = products.find((prod) => prod.id === Number(id));
                            navigate(`edit-product/${id}`, { state: { product: p } });
                        } : dataMode === "archived" && canUpdate ? (id) => {
                            const p = products.find((prod) => prod.id === Number(id));
                            if (p) handleRestore(p);
                        } : undefined}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-full mb-4">
                            <ShoppingCart size={40} className="text-gray-500 dark:text-gray-400" />
                        </div>
                        <p className="text-lg font-semibold text-gray-700 dark:text-gray-200">
                            No products found
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Try adjusting your search{dataMode === "live" ? " or add a new product" : ""}
                        </p>
                    </div>
                )}
            </section>

            <section className="space-y-4">
                <OdooStockTable
                    odooProducts={odooProducts}
                    odooStockLoading={odooStockLoading}
                    odooStockError={odooStockError}
                    loadOdooStock={loadOdooStock}
                />
            </section>


            {openConfirmation && (
                <ConfirmationPopup
                    open={openConfirmation}
                    title="Archive"
                    type="warning"
                    message={`Are you sure want to archive "${targetProduct?.productName}"? It will no longer be visible to customers.`}
                    onClose={() => setOpenConfirmation(false)}
                    closeButtonText="Cancel"
                    confirmButtonText="Archive"
                    loading={archiving}
                    onConfirm={handleDeleteConfirm}
                />
            )}
            {openSuccess && (
                <ConfirmationPopup
                    open={openSuccess}
                    type="success"
                    title="Archived"
                    message="Product has been archived successfully."
                    onClose={() => setOpenSuccess(false)}
                    closeButtonText="Dismiss"
                    confirmButtonText="OK"
                    onConfirm={() => setOpenSuccess(false)}
                />
            )}
        </main>
    );
}