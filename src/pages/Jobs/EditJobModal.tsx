import { useState } from "react";
import { toast } from "sonner";
import Modal from "../../component/Table/Modal";
import Button from "../../component/Buttons/Button";
import type { JobCategory } from "../../service/jobCategoryApi";
import { getErrorMessage, request } from "../../utils/examApi";
import type { EmploymentType, JobPostingItem, JobTestOption } from "./Jobs";

const INPUT_CLASS =
    "mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white";
const LABEL_CLASS = "block text-sm font-medium text-gray-700 dark:text-gray-200";

const WORK_MODES = ["On-site", "Hybrid", "Remote"];

type Props = {
    job: JobPostingItem;
    categories: JobCategory[];
    jobTests: JobTestOption[];
    onClose: () => void;
    onSaved: (job: JobPostingItem) => void;
};

/** Mount with key={job.id} so the form always starts from the chosen job. */
export default function EditJobModal({ job, categories, jobTests, onClose, onSaved }: Props) {
    const [form, setForm] = useState({
        title: job.title,
        department: job.department ?? "",
        location: job.location,
        workMode: job.workMode ?? "On-site",
        employmentType: job.employmentType,
        experienceRequired: job.experienceRequired ?? "",
        salaryRange: job.salaryRange ?? "",
        applicationDeadline: job.applicationDeadline ?? "",
        description: job.description,
        requirements: job.requirements ?? "",
        categoryId: job.categoryId != null ? String(job.categoryId) : "",
        jobTestId: job.jobTestId != null ? String(job.jobTestId) : "",
    });
    const [saving, setSaving] = useState(false);

    const set = (key: keyof typeof form) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [key]: e.target.value }));

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.location.trim() || !form.description.trim()) {
            toast.error("Title, location, and job description are required");
            return;
        }
        setSaving(true);
        try {
            const updated = await request<JobPostingItem>(`/admin/jobs/${job.id}`, {
                method: "PUT",
                body: JSON.stringify({
                    title: form.title.trim(),
                    department: form.department.trim() || null,
                    location: form.location.trim(),
                    workMode: form.workMode,
                    employmentType: form.employmentType,
                    experienceRequired: form.experienceRequired.trim() || null,
                    salaryRange: form.salaryRange.trim() || null,
                    applicationDeadline: form.applicationDeadline || null,
                    description: form.description.trim(),
                    requirements: form.requirements.trim() || null,
                    categoryId: form.categoryId ? Number(form.categoryId) : null,
                    jobTestId: form.jobTestId ? Number(form.jobTestId) : null,
                }),
            });
            onSaved(updated);
            toast.success("Job updated");
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const workModes = WORK_MODES.includes(form.workMode) ? WORK_MODES : [form.workMode, ...WORK_MODES];
    // Keeps the job's own category selectable even if the category list failed to load.
    const categoryMissing = job.categoryId != null && !categories.some((cat) => cat.id === job.categoryId);

    return (
        <Modal open title="Edit Job Post" onClose={onClose} size="lg">
            <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                    <label className={LABEL_CLASS}>
                        Job Title *
                        <input required maxLength={180} value={form.title} onChange={set("title")} className={INPUT_CLASS} />
                    </label>
                    <label className={LABEL_CLASS}>
                        Department
                        <input maxLength={120} value={form.department} onChange={set("department")} className={INPUT_CLASS} />
                    </label>
                    <label className={LABEL_CLASS}>
                        Location *
                        <input required maxLength={150} value={form.location} onChange={set("location")} className={INPUT_CLASS} />
                    </label>
                    <label className={LABEL_CLASS}>
                        Job Category
                        <select value={form.categoryId} onChange={set("categoryId")} className={INPUT_CLASS}>
                            <option value="">No category</option>
                            {categoryMissing && <option value={String(job.categoryId)}>{job.categoryName}</option>}
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}{cat.active ? "" : " (hidden in app)"}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className={LABEL_CLASS}>
                        Step 2 Test (in app)
                        <select value={form.jobTestId} onChange={set("jobTestId")} className={INPUT_CLASS}>
                            <option value="">No test</option>
                            {job.jobTestId != null && !jobTests.some((t) => t.id === job.jobTestId) && (
                                <option value={String(job.jobTestId)}>{job.jobTestTitle ?? "Current test"}</option>
                            )}
                            {jobTests.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.title} — {t.questionCount} questions, {t.durationMinutes} min
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className={LABEL_CLASS}>
                        Work Mode
                        <select value={form.workMode} onChange={set("workMode")} className={INPUT_CLASS}>
                            {workModes.map((mode) => <option key={mode} value={mode}>{mode}</option>)}
                        </select>
                    </label>
                    <label className={LABEL_CLASS}>
                        Job Type
                        <select
                            value={form.employmentType}
                            onChange={(e) => setForm((prev) => ({ ...prev, employmentType: e.target.value as EmploymentType }))}
                            className={INPUT_CLASS}
                        >
                            <option value="FULL_TIME">Full-time</option>
                            <option value="INTERNSHIP">Internship</option>
                            <option value="CONTRACT">Contract</option>
                            <option value="PART_TIME">Part-time</option>
                        </select>
                    </label>
                    <label className={LABEL_CLASS}>
                        Experience
                        <input maxLength={80} value={form.experienceRequired} onChange={set("experienceRequired")} className={INPUT_CLASS} />
                    </label>
                    <label className={LABEL_CLASS}>
                        Salary / Stipend
                        <input maxLength={120} value={form.salaryRange} onChange={set("salaryRange")} className={INPUT_CLASS} />
                    </label>
                    <label className={LABEL_CLASS}>
                        Last Date to Apply
                        <input type="date" value={form.applicationDeadline} onChange={set("applicationDeadline")} className={INPUT_CLASS} />
                    </label>
                </div>

                <label className={LABEL_CLASS}>
                    Job Description *
                    <textarea required rows={5} value={form.description} onChange={set("description")} className={INPUT_CLASS} />
                </label>
                <label className={LABEL_CLASS}>
                    Skills & Qualifications
                    <textarea rows={3} value={form.requirements} onChange={set("requirements")} className={INPUT_CLASS} />
                </label>

                <div className="flex justify-end gap-2">
                    <Button buttonText="Cancel" varient="secondary" onClick={onClose} />
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
