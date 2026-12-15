import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PackagePlus, Pencil, Power, X } from "lucide-react";
import {
    createServicePackage,
    deleteServicePackage,
    getServicePackagesAdmin,
    updateServicePackage,
    type ServicePackageRow,
    type ServiceRow,
} from "../../service/serviceApi";
import Button from "../Buttons/Button";

interface Props {
    service: ServiceRow | null;
    open: boolean;
    onClose: () => void;
    onUpdated?: () => void;
}

export default function ServicePackagesModal({ service, open, onClose, onUpdated }: Props) {
    const [packages, setPackages] = useState<ServicePackageRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [editingId, setEditingId] = useState<number | null>(null);
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [durationMinutes, setDurationMinutes] = useState("");
    const [displayOrder, setDisplayOrder] = useState("0");
    const [description, setDescription] = useState("");

    const loadPackages = useCallback(async () => {
        if (!service?.id) return;
        setLoading(true);
        setError(null);
        try {
            const list = await getServicePackagesAdmin(service.id, true);
            setPackages(list);
        } catch (err: any) {
            setError(errorText(err, "Failed to load packages"));
        } finally {
            setLoading(false);
        }
    }, [service?.id]);

    useEffect(() => {
        if (open && service?.id) {
            loadPackages();
        }
    }, [open, service?.id, loadPackages]);

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setPrice("");
        setDurationMinutes("");
        setDisplayOrder("0");
        setDescription("");
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!service?.id) return;
        if (!name.trim() || !price || Number(price) <= 0) {
            setError("Package name and valid price are required");
            return;
        }

        setSubmitting(true);
        setError(null);
        const payload = {
            name: name.trim(),
            description: description.trim() || undefined,
            price: Number(price),
            durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
            displayOrder: Number(displayOrder || 0),
            active: true,
        };

        try {
            if (editingId) {
                await updateServicePackage(service.id, editingId, payload);
            } else {
                await createServicePackage(service.id, payload);
            }
            resetForm();
            await loadPackages();
            onUpdated?.();
        } catch (err: any) {
            setError(errorText(err, "Failed to save package"));
        } finally {
            setSubmitting(false);
        }
    };

    const handleStartEdit = (pkg: ServicePackageRow) => {
        setEditingId(pkg.id);
        setName(pkg.name);
        setPrice(String(pkg.price));
        setDurationMinutes(pkg.durationMinutes ? String(pkg.durationMinutes) : "");
        setDisplayOrder(String(pkg.displayOrder ?? 0));
        setDescription(pkg.description || "");
    };

    const handleToggleActive = async (pkg: ServicePackageRow) => {
        if (!service?.id) return;
        try {
            if (pkg.active) {
                await deleteServicePackage(service.id, pkg.id);
            } else {
                await updateServicePackage(service.id, pkg.id, { active: true });
            }
            await loadPackages();
            onUpdated?.();
        } catch (err: any) {
            setError(errorText(err, "Failed to update package status"));
        }
    };

    if (!open || !service) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                        <PackagePlus className="text-yellow-500" size={20} />
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                Packages — {service.serviceName}
                            </h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Configure selectable packages and prices for mobile app customers
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        <X size={20} />
                    </button>
                </div>

                {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

                <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                        type="text"
                        placeholder="Package name (e.g. Up to 2 Acres)"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                    <input
                        type="number"
                        step="0.01"
                        placeholder="Price in ₹ (e.g. 1499)"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                    <input
                        type="number"
                        placeholder="Duration (mins)"
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                    <input
                        type="number"
                        placeholder="Display order (0, 1, 2...)"
                        value={displayOrder}
                        onChange={(e) => setDisplayOrder(e.target.value)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                    <input
                        type="text"
                        placeholder="Description / scope (optional)"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm sm:col-span-2 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />

                    <div className="flex items-center gap-2 sm:col-span-2">
                        <Button
                            buttonText={submitting ? "Saving..." : editingId ? "Update Package" : "Add Package"}
                            varient="primary"
                            type="submit"
                        />
                        {editingId && (
                            <Button
                                buttonText="Cancel Edit"
                                varient="secondary"
                                type="button"
                                onClick={resetForm}
                            />
                        )}
                    </div>
                </form>

                <div className="mt-5 max-h-64 divide-y divide-gray-200 overflow-y-auto border-t border-gray-200 dark:divide-gray-700 dark:border-gray-700">
                    {loading ? (
                        <p className="py-4 text-sm text-gray-500">Loading packages...</p>
                    ) : packages.length === 0 ? (
                        <p className="py-4 text-sm text-gray-500">No packages added yet.</p>
                    ) : (
                        packages.map((pkg) => (
                            <div key={pkg.id} className="flex items-center justify-between py-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-gray-900 dark:text-white">{pkg.name}</span>
                                        <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-bold text-yellow-800">
                                            ₹{Number(pkg.price).toLocaleString("en-IN")}
                                        </span>
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${pkg.active
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                                }`}
                                        >
                                            {pkg.active ? "Active" : "Inactive"}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {pkg.durationMinutes ? `${pkg.durationMinutes} mins • ` : ""}
                                        {pkg.description || "No description"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleStartEdit(pkg)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
                                    >
                                        <Pencil size={13} /> Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleToggleActive(pkg)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
                                    >
                                        <Power size={13} /> {pkg.active ? "Disable" : "Enable"}
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}