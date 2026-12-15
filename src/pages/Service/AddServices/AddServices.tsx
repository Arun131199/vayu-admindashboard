import { reportLoadError, errorText } from "../../../utils/friendlyError";
import { ArrowLeft, GraduationCap, Image, SquareStack, Tag, Text } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import AllInputFields from "../../../component/AllInputFields/AllInputFields";
import Button from "../../../component/Buttons/Button";
import {
    createService,
    getActiveServiceCategories,
    updateService,
    type ServiceCategoryRow,
    type ServiceRow,
} from "../../../service/serviceApi";

type AddServiceFormData = {
    serviceName: string;
    serviceId: string;
    categoryId: string;
    category: string;
    aboutService: string;
    useCases: string;
    traditionalSpecific: string;
    droneSpecific: string;
};

export default function AddServices() {
    const navigate = useNavigate();
    const { serviceId: routeServiceId } = useParams();
    const location = useLocation();
    const isEdit = Boolean(routeServiceId);
    const selectedService = (location.state as ServiceRow | undefined) ?? null;

    const [categories, setCategories] = useState<ServiceCategoryRow[]>([]);
    const [formData, setFormData] = useState<AddServiceFormData>({
        serviceName: "",
        serviceId: "",
        categoryId: "",
        category: "",
        aboutService: "",
        useCases: "",
        traditionalSpecific: "",
        droneSpecific: "",
    });
    const [serviceImage, setServiceImage] = useState<File | null>(null);
    const [photos, setPhotos] = useState<File[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getActiveServiceCategories()
            .then((list) => setCategories(list))
            .catch((err) => reportLoadError(err, "Categories could not be loaded. Please refresh and try again"));
    }, []);

    const handleOnchange = (
        e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        if (name === "categoryId") {
            const matched = categories.find((c) => String(c.id) === value);
            setFormData((prev) => ({
                ...prev,
                categoryId: value,
                category: matched?.name ?? "",
            }));
            return;
        }
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);

        const payload = {
            serviceName: formData.serviceName,
            serviceId: formData.serviceId,
            categoryId: formData.categoryId ? Number(formData.categoryId) : null,
            category: formData.category || undefined,
            aboutService: formData.aboutService,
            useCases: formData.useCases.split("\n").map((s) => s.trim()).filter(Boolean),
            traditionalSpecific: formData.traditionalSpecific.split("\n").map((s) => s.trim()).filter(Boolean),
            droneSpecific: formData.droneSpecific.split("\n").map((s) => s.trim()).filter(Boolean),
        };

        try {
            if (isEdit && selectedService) {
                await updateService(String(selectedService.id), payload, serviceImage, photos);
            } else {
                await createService(payload, serviceImage, photos);
            }
            navigate(-1);
        } catch (err) {
            console.error(err);
            setError(errorText(err, "Failed to save service. Please check the fields and try again."));
        } finally {
            setSubmitting(false);
        }
    };

    useEffect(() => {
        if (!isEdit || !selectedService) return;

        setFormData({
            serviceName: selectedService.serviceName,
            serviceId: selectedService.serviceId,
            categoryId: selectedService.categoryId ? String(selectedService.categoryId) : "",
            category: selectedService.category ?? "",
            aboutService: selectedService.aboutService,
            useCases: (selectedService.useCases ?? []).join("\n"),
            traditionalSpecific: (selectedService.traditionalSpecific ?? []).join("\n"),
            droneSpecific: (selectedService.droneSpecific ?? []).join("\n"),
        });
    }, [isEdit, selectedService]);

    const fieldTypes = [
        {
            id: 1, label: "Service Name", labelFor: "serviceName", placeholder: "Enter the service name",
            name: "serviceName", required: true, type: "text", isDropDown: false, icon: GraduationCap,
            onChange: handleOnchange, value: formData.serviceName,
        },
        {
            id: 2, label: "Service ID", labelFor: "serviceId", placeholder: "Enter a unique service ID",
            name: "serviceId", required: true, type: "text", isDropDown: false, icon: SquareStack,
            onChange: handleOnchange, value: formData.serviceId,
        },
        {
            id: 4, label: "About Service", labelFor: "aboutService", placeholder: "Describe the service (10-2000 chars)",
            name: "aboutService", required: true, type: "textarea", isDropDown: false, icon: Text,
            onChange: handleOnchange, value: formData.aboutService,
        },
        {
            id: 5, label: "Use Cases (one per line)", labelFor: "useCases", placeholder: "e.g. Crop spraying\nSurveillance",
            name: "useCases", required: true, type: "textarea", isDropDown: false, icon: Text,
            onChange: handleOnchange, value: formData.useCases,
        },
    ];

    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === "Escape") navigate(-1);
        };
        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
    }, [navigate]);

    return (
        <main className="space-y-4">
            <section className="flex space-x-4">
                <button
                    type="button"
                    className="hover:scale-105 dark:text-white transition-transform duration-200 ease-in cursor-pointer"
                    onClick={() => navigate(-1)}
                >
                    <ArrowLeft />
                </button>
                <p className="text-xl font-semibold dark:text-white">
                    {isEdit ? "Edit Service" : "Add Services"}
                </p>
            </section>
            <form
                onSubmit={handleSubmit}
                className="bg-white shadow-xl space-y-4 dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
            >
                {error && <p className="text-red-500">{error}</p>}
                <section className="grid grid-cols-2 gap-4">
                    {fieldTypes.slice(0, 2).map((value) => (
                        <div key={value.id}>
                            <AllInputFields
                                name={value.name}
                                label={value.label}
                                labelFor={value.labelFor}
                                placeholder={value.placeholder}
                                icon={value.icon}
                                type={value.type}
                                isDropDown={value.isDropDown}
                                onChange={value.onChange}
                                value={value.value}
                                required={value.required}
                            />
                        </div>
                    ))}

                    {/* Category Dropdown */}
                    <div className="col-span-2">
                        <label
                            htmlFor="categoryId"
                            className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200"
                        >
                            <Tag size={15} className="mr-1 inline" /> Category
                        </label>
                        <select
                            id="categoryId"
                            name="categoryId"
                            value={formData.categoryId}
                            onChange={handleOnchange}
                            required
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        >
                            <option value="">-- Select Service Category --</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={String(cat.id)}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {fieldTypes.slice(2).map((value) => (
                        <div key={value.id} className="col-span-2">
                            <AllInputFields
                                name={value.name}
                                label={value.label}
                                labelFor={value.labelFor}
                                placeholder={value.placeholder}
                                icon={value.icon}
                                type={value.type}
                                isDropDown={value.isDropDown}
                                onChange={value.onChange}
                                value={value.value}
                                required={value.required}
                            />
                        </div>
                    ))}
                </section>

                <section className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                            <Image size={16} className="mr-1 inline" /> Service Image
                        </label>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => setServiceImage(e.target.files?.[0] ?? null)}
                            className="w-full text-sm dark:text-gray-300"
                        />
                        {isEdit && selectedService?.serviceImage && !serviceImage && (
                            <img
                                src={selectedService.serviceImage}
                                alt="current"
                                className="mt-2 h-32 w-32 rounded-lg object-cover"
                            />
                        )}
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                            Photos (up to 10, images or videos)
                        </label>
                        <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp,video/mp4,video/avi,video/mov,video/mkv"
                            onChange={(e) => setPhotos(e.target.files ? Array.from(e.target.files) : [])}
                            className="w-full text-sm dark:text-gray-300"
                        />
                    </div>
                </section>

                <section className="flex items-center justify-center">
                    <Button
                        buttonText={submitting ? "Saving..." : isEdit ? "Update Service" : "Submit"}
                        varient="primary"
                        type="submit"
                    />
                </section>
            </form>
        </main>
    );
}