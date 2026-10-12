import { Plus, Search, ShoppingCart, Calculator, Package, AlertTriangle, TrendingDown } from "lucide-react";
import Button from "../../../component/Buttons/Button";
import ProductCard from "../../../component/Cards/ProductCard";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmationPopup from "../../../component/Popup/ConfirmationPopup";
import StatusCard from "../../../component/Cards/StatusCard";
import {
    getAllProducts,
    getArchivedProducts,
    deleteProduct,
    restoreProduct,
    getProductStats,
    type ProductRow,
    type ProductStats,
    type OdooProductStock,
    getOdooProducts,
} from "../../../service/productApi";
import { useAuth } from "../../../context/AuthContext";

export default function ProductsMain() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const [dataMode, setDataMode] = useState<"live" | "archived">("live");

    const canWrite = permissions?.includes("PRODUCT_WRITE");
    const canUpdate = permissions?.includes("PRODUCT_UPDATE");
    const canDelete = permissions?.includes("PRODUCT_DELETE");

    const [openConfirmation, setOpenConfirmation] = useState(false);
    const [openSuccess, setOpenSuccess] = useState(false);
    const [targetProduct, setTargetProduct] = useState<ProductRow | null>(null);
    const [getSearchTerm, setSearchTerm] = useState("");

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
            console.error(err);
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
        p.category.toLowerCase().includes(getSearchTerm.toLowerCase())
    );

    const handleDeleteConfirm = async () => {
        if (!targetProduct) return;
        await deleteProduct(targetProduct.id);
        setOpenConfirmation(false);
        setOpenSuccess(true);
        await loadProducts("live");
        await loadStats();
    };

    const handleRestore = async (product: ProductRow) => {
        if (!confirm(`Restore "${product.productName}" back to live products?`)) return;
        await restoreProduct(product.id);
        await loadProducts("archived");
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
                            : "Products hidden from customers — restore anytime"}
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
                                (op) => op.id === Number(p.productId)
                            );

                            const currentStock =
                                odooProduct?.qty_available ?? p.stock;

                            return {
                                id: p.id,
                                type: p.category,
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


                        onClickDelete={dataMode === "live" && canDelete ? (id) => {
                            const p = products.find((prod) => prod.id === Number(id));
                            if (p) {
                                setTargetProduct(p);
                                setOpenConfirmation(true);
                            }
                        } : undefined}

                        onClickEdit={dataMode === "live" && canUpdate ? (id) => {
                            const p = products.find((prod) => prod.id === Number(id));
                            navigate(`edit-product/${id}`, { state: { product: p } });
                        } : dataMode === "archived" ? (id) => {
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
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold dark:text-white">
                            Odoo Live Stock
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Current inventory fetched directly from Odoo
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadOdooStock}
                        disabled={odooStockLoading}
                        className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800"
                    >
                        <svg
                            className={`h-4 w-4 ${odooStockLoading ? "animate-spin" : ""}`}
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                            />
                        </svg>
                        {odooStockLoading ? "Refreshing..." : "Refresh Stock"}
                    </button>
                </div>

                {odooStockError && (
                    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
                        <svg
                            className="mt-0.5 h-4 w-4 shrink-0"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                            />
                        </svg>
                        <span>{odooStockError}</span>
                    </div>
                )}

                {odooStockLoading && odooProducts.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 rounded-lg border p-8 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                        <svg
                            className="h-5 w-5 animate-spin"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
                            />
                        </svg>
                        Loading Odoo stock...
                    </div>
                ) : odooProducts.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                        No stock data available. Try refreshing.
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-lg border shadow-sm dark:border-gray-700">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                    <tr>
                                        <th scope="col" className="px-4 py-3 font-medium">
                                            Odoo Product
                                        </th>
                                        <th scope="col" className="px-4 py-3 font-medium">
                                            Product ID
                                        </th>
                                        <th scope="col" className="px-4 py-3 text-right font-medium">
                                            On Hand
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                    {odooProducts.map((product) => {
                                        const qty = Number(product.qty_available);
                                        const stockStyles =
                                            qty <= 0
                                                ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400"
                                                : qty < 10
                                                    ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
                                                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400";

                                        return (
                                            <tr
                                                key={product.id}
                                                className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60"
                                            >
                                                <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                                                    {product.name}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="rounded-md bg-gray-100 px-2 py-1 font-mono text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                                        #{product.id}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <span
                                                        className={`inline-flex min-w-12 justify-center rounded-full px-2.5 py-1 text-xs font-semibold ${stockStyles}`}
                                                    >
                                                        {product.qty_available}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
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