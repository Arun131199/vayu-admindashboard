import { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, Download, Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage, request } from "../../utils/examApi";
import type { ColumnDef } from "../../component/Table/tableTypes";
import Table from "../../component/Table/Table";
import Modal from "../../component/Table/Modal";
import { hasPermission } from "../../utils/permissions";
import { getJobCategories, type JobCategory } from "../../service/jobCategoryApi";
import EditJobModal from "./EditJobModal";
import HiringSteps, { type HiringStage } from "./HiringSteps";
import { confirmDialog } from "../../component/Popup/confirmDialog";


export type EmploymentType = "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT";
export type JobStatus = "OPEN" | "CLOSED";
export type ApplicationStatus = "APPLIED" | "SHORTLISTED" | "REJECTED" | "HIRED";
export type Gender = "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
export type StageResult = "PENDING" | "PASSED" | "FAILED";

/** A test marked "Job test" in the Tests module, for step 2 of the hiring steps. */
export type JobTestOption = {
    id: number;
    title: string;
    questionCount: number;
    uploadedQuestions: number;
    durationMinutes: number;
};

export type JobPostingItem = {
    id: number;
    title: string;
    department: string | null;
    location: string;
    workMode: string;
    employmentType: EmploymentType;
    experienceRequired: string | null;
    salaryRange: string | null;
    description: string;
    requirements: string | null;
    applicationDeadline: string | null;
    status: JobStatus;
    postedBy: string | null;
    createdAt: string;
    applicantCount: number;
    categoryId: number | null;
    categoryName: string | null;
    jobTestId: number | null;
    jobTestTitle: string | null;
};

export type JobApplicationItem = {
    id: number;
    jobId: number;
    jobTitle: string;
    userId: number;
    applicantName: string;
    applicantEmail: string;
    applicantMobile: string;
    applicantGender: Gender;
    portfolioUrl: string | null;
    coverNote: string | null;
    resumeOriginalName: string;
    resumeViewUrl: string;
    resumeSizeBytes: number;
    status: ApplicationStatus;
    appliedAt: string;
    interviewDate: string | null;
    interviewTime: string | null;
    interviewMode: string | null;
    interviewDetails: string | null;
    interviewMailSentAt: string | null;
    // hiring steps
    onlineInterview: StageResult;
    test: StageResult;
    inPerson: StageResult;
    currentStep: number;
    testStatus: "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED";
    testScore: number | null;
    testTotal: number | null;
    testPercentage: number | null;
    selectionMailSentAt: string | null;
};

export default function Jobs() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "JOB", "WRITE");
    const canUpdate = hasPermission(permissions, "JOB", "UPDATE");
    const canDelete = hasPermission(permissions, "JOB", "DELETE");
    const [jobs, setJobs] = useState<JobPostingItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [posting, setPosting] = useState(false);

    // LinkedIn-style job form state
    const [title, setTitle] = useState("");
    const [department, setDepartment] = useState("");
    const [location, setLocation] = useState("Chennai");
    const [workMode, setWorkMode] = useState("On-site");
    const [employmentType, setEmploymentType] = useState<EmploymentType>("FULL_TIME");
    const [experienceRequired, setExperienceRequired] = useState("0 - 2 yrs");
    const [salaryRange, setSalaryRange] = useState("");
    const [applicationDeadline, setApplicationDeadline] = useState("");
    const [description, setDescription] = useState("");
    const [requirements, setRequirements] = useState("");
    const [categories, setCategories] = useState<JobCategory[]>([]);
    const [categoryId, setCategoryId] = useState("");
    // step 2 test for a new job, and the tests that can be picked
    const [jobTestId, setJobTestId] = useState("");
    const [jobTests, setJobTests] = useState<JobTestOption[]>([]);
    const [stageBusyId, setStageBusyId] = useState<number | null>(null);

    // Job details modal state
    const [viewingJob, setViewingJob] = useState<JobPostingItem | null>(null);

    const [editingJob, setEditingJob] = useState<JobPostingItem | null>(null);

    // Applicants modal state
    const [selectedJobForApps, setSelectedJobForApps] = useState<JobPostingItem | null>(null);
    const [applications, setApplications] = useState<JobApplicationItem[]>([]);
    const [loadingApps, setLoadingApps] = useState(false);

    const [mailTargetApp, setMailTargetApp] = useState<JobApplicationItem | null>(null);
    const [templateType, setTemplateType] = useState<"SHORTLIST_INTERVIEW" | "TECHNICAL_ROUND" | "HR_INTERVIEW" | "SELECTED">("SHORTLIST_INTERVIEW");
    // the same mail modal sends the "you are selected" mail after all 3 steps
    const isSelectionMail = templateType === "SELECTED";
    const [interviewDate, setInterviewDate] = useState("");
    const [interviewTime, setInterviewTime] = useState("10:30 AM");
    const [interviewMode, setInterviewMode] = useState("ONLINE");
    const [interviewDetails, setInterviewDetails] = useState("");
    const [extraNotes, setExtraNotes] = useState("");
    const [sendingMail, setSendingMail] = useState(false);

    const [viewMode, setViewMode] = useState<"live" | "archived">("live");

    const loadJobs = useCallback(async () => {
        setLoading(true);
        try {
            const list = await request<JobPostingItem[]>(viewMode === "live" ? "/admin/jobs" : "/admin/jobs/archived");
            setJobs(list ?? []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [viewMode]);

    // Archiving closes the job, so it disappears from the public job list too.
    const handleArchiveSelected = async (rows: JobPostingItem[]) => {
        const results = await Promise.allSettled(
            rows.map((row) => request<JobPostingItem>(`/admin/jobs/${row.id}/archive`, { method: "PATCH" }))
        );
        const failed = results.filter((r) => r.status === "rejected").length;
        await loadJobs();
        if (failed > 0) throw new Error(`${failed} of ${rows.length} job(s) could not be archived. Please try again`);
    };

    const handleRestoreJob = async (row: JobPostingItem) => {
        if (!(await confirmDialog({ title: "Restore?", message: `Restore "${row.title}"? It stays closed until you reopen it.`, type: "info", confirmText: "Restore" }))) return;
        try {
            await request<JobPostingItem>(`/admin/jobs/${row.id}/restore`, { method: "PATCH" });
            toast.success("Job restored");
            await loadJobs();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const openInterviewMailModal = (app: JobApplicationItem) => {
        setMailTargetApp(app);
        setTemplateType("SHORTLIST_INTERVIEW");
        setInterviewDate(app.interviewDate || "");
        setInterviewTime(app.interviewTime || "10:30 AM");
        setInterviewMode(app.interviewMode || "ONLINE");
        setInterviewDetails(app.interviewDetails || "");
        setExtraNotes("");
    };

    const openSelectionMailModal = (app: JobApplicationItem) => {
        setMailTargetApp(app);
        setTemplateType("SELECTED");
        setInterviewDate("");
        setInterviewTime("10:00 AM");
        setInterviewMode(""); // work location
        setInterviewDetails(""); // joining details
        setExtraNotes("");
    };

    useEffect(() => {
        loadJobs();
    }, [loadJobs]);

    useEffect(() => {
        getJobCategories()
            .then((list) => setCategories(list ?? []))
            .catch((err) => toast.error(getErrorMessage(err)));
        request<JobTestOption[]>("/admin/jobs/tests")
            .then((list) => setJobTests(list ?? []))
            .catch(() => setJobTests([]));
    }, []);

    const handleCategoryChange = async (job: JobPostingItem, nextCategoryId: string) => {
        try {
            const updated = await request<JobPostingItem>(`/admin/jobs/${job.id}/category`, {
                method: "PATCH",
                body: JSON.stringify({ categoryId: nextCategoryId ? Number(nextCategoryId) : null }),
            });
            setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
            toast.success(`Moved to ${updated.categoryName ?? "no category"}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const handlePostJob = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !location.trim() || !description.trim()) {
            toast.error("Title, location, and job description are required");
            return;
        }
        if (categories.length > 0 && !categoryId) {
            toast.error("Please choose a job category");
            return;
        }

        setPosting(true);
        try {
            const created = await request<JobPostingItem>("/admin/jobs", {
                method: "POST",
                body: JSON.stringify({
                    title: title.trim(),
                    department: department.trim() || null,
                    location: location.trim(),
                    workMode,
                    employmentType,
                    experienceRequired: experienceRequired.trim() || null,
                    salaryRange: salaryRange.trim() || null,
                    applicationDeadline: applicationDeadline || null,
                    description: description.trim(),
                    requirements: requirements.trim() || null,
                    categoryId: categoryId ? Number(categoryId) : null,
                    jobTestId: jobTestId ? Number(jobTestId) : null,
                }),
            });
            setJobs((prev) => [created, ...prev]);
            setJobTestId("");
            setTitle("");
            setDepartment("");
            setSalaryRange("");
            setApplicationDeadline("");
            setDescription("");
            setRequirements("");
            toast.success("Job posted live!");
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setPosting(false);
        }
    };

    const handleToggleJobStatus = async (job: JobPostingItem) => {
        const nextStatus: JobStatus = job.status === "OPEN" ? "CLOSED" : "OPEN";
        try {
            const updated = await request<JobPostingItem>(`/admin/jobs/${job.id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus }),
            });
            setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));

            toast.success(`Job marked as ${nextStatus}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const onStatusChange = async (app: JobApplicationItem, nextStatus: ApplicationStatus) => {
        await handleApplicationStatus(app.id, nextStatus);
        if (nextStatus === "SHORTLISTED") {
            openInterviewMailModal({ ...app, status: nextStatus });
        }
    };

    const handleSendInterviewMail = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!mailTargetApp) return;
        if (!interviewDate || !interviewTime.trim()) {
            toast.error(isSelectionMail ? "Please select joining date and reporting time" : "Please select interview date and time");
            return;
        }

        setSendingMail(true);
        try {
            const updated = await request<JobApplicationItem>(
                `/admin/jobs/applications/${mailTargetApp.id}/interview-mail`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        templateType,
                        interviewDate,
                        interviewTime: interviewTime.trim(),
                        interviewMode: interviewMode.trim() || null,
                        interviewDetails: interviewDetails.trim() || null,
                        extraNotes: extraNotes.trim() || null,
                    }),
                }
            );
            setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            setMailTargetApp(null);
            toast.success(`${isSelectionMail ? "Selection" : "Interview"} mail sent to ${updated.applicantEmail}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSendingMail(false);
        }
    };

    const handleDeleteJobRow = async (job: JobPostingItem) => {
        await request<void>(`/admin/jobs/${job.id}`, { method: "DELETE" });
        setJobs((prev) => prev.filter((j) => j.id !== job.id));
        if (viewingJob?.id === job.id) setViewingJob(null);
        if (selectedJobForApps?.id === job.id) {
            setSelectedJobForApps(null);
            setApplications([]);
        }
    };

    const openApplicants = async (job: JobPostingItem) => {
        setSelectedJobForApps(job);
        setLoadingApps(true);
        try {
            const apps = await request<JobApplicationItem[]>(`/admin/jobs/${job.id}/applications`);
            setApplications(apps ?? []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingApps(false);
        }
    };

    const handleApplicationStatus = async (appId: number, status: ApplicationStatus) => {
        try {
            const updated = await request<JobApplicationItem>(`/admin/jobs/applications/${appId}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status }),
            });
            setApplications((prev) => prev.map((a) => (a.id === appId ? updated : a)));
            toast.success(`Applicant marked as ${status}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    /** Pass, fail or undo one hiring step; the overall status follows on the server. */
    const handleStage = async (app: JobApplicationItem, stage: HiringStage, result: StageResult) => {
        setStageBusyId(app.id);
        try {
            const updated = await request<JobApplicationItem>(`/admin/jobs/applications/${app.id}/stage`, {
                method: "PATCH",
                body: JSON.stringify({ stage, result }),
            });
            setApplications((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
            const label = stage === "ONLINE_INTERVIEW" ? "Online interview" : stage === "TEST" ? "Test" : "In-person interview";
            toast.success(result === "PENDING" ? `${label} reset` : `${label}: ${result === "PASSED" ? "passed" : "not selected"}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setStageBusyId(null);
        }
    };

    const columns = useMemo<ColumnDef<JobPostingItem>[]>(
        () => [
            {
                key: "title",
                header: "Job Title",
                accessor: "title",
                render: (row: any) => (
                    <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{row.title}</p>
                        {row.department && (
                            <p className="text-xs text-gray-500">{row.department}</p>
                        )}
                    </div>
                ),
            },
            {
                key: "categoryName",
                header: "Category",
                accessor: (row) => row.categoryName || "Not set",
            },
            {
                key: "location",
                header: "Location & Mode",
                accessor: "location",
                render: (row: any) => (
                    <span className="text-xs text-gray-700 dark:text-gray-300">
                        {row.location} · {row.workMode}
                    </span>
                ),
            },
            {
                key: "employmentType",
                header: "Type",
                accessor: "employmentType",
                render: (row: any) => (
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {row.employmentType.replace("_", " ")}
                    </span>
                ),
            },
            {
                key: "experienceRequired",
                header: "Experience",
                accessor: "experienceRequired",
                render: (row: any) => <span className="text-xs">{row.experienceRequired || "-"}</span>,
            },
            {
                key: "salaryRange",
                header: "Salary / CTC",
                accessor: "salaryRange",
                render: (row: any) => <span className="text-xs">{row.salaryRange || "-"}</span>,
            },
            {
                key: "applicationDeadline",
                header: "Deadline",
                accessor: "applicationDeadline",
                render: (row: any) => <span className="text-xs">{row.applicationDeadline || "-"}</span>,
            },
            {
                key: "applicantCount",
                header: "Applicants",
                accessor: "applicantCount",
                render: (row: any) => (
                    <button
                        type="button"
                        onClick={() => openApplicants(row)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                        <Users size={13} />
                        {row.applicantCount}
                    </button>
                ),
            },
            {
                key: "status",
                header: "Status",
                accessor: "status",
                render: (row: any) => (
                    <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${row.status === "OPEN"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-200 text-gray-700"
                            }`}
                    >
                        {row.status}
                    </span>
                ),
            },
        ],
        []
    );

    return (
        <main className="space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                        <Briefcase size={22} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Post a Job (Careers)</h1>
                        <p className="text-sm text-gray-500">
                            Publish LinkedIn-style job openings for mobile app users and review PDF resumes.
                        </p>
                    </div>
                </div>
            </section>

            {/* LinkedIn-Style Job Composer */}
            {canWrite && <form
                onSubmit={handlePostJob}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
            >
                <div className="flex items-center gap-2 font-bold text-gray-900">
                    <Plus size={18} />
                    <h2>Create Job Post</h2>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Job title (e.g., Drone Flight Engineer)"
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                    <input
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="Department (e.g., Flight Ops, Engineering)"
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                    <input
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Location (e.g., Chennai, Tamil Nadu)"
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                    <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        disabled={categories.length === 0}
                        aria-label="Job category"
                        className="rounded-xl border border-gray-200 px-3 py-3 text-sm disabled:text-gray-400"
                    >
                        <option value="">
                            {categories.length === 0 ? "No categories yet (add in Job Categories)" : "Choose job category *"}
                        </option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}{cat.active ? "" : " (hidden in app)"}
                            </option>
                        ))}
                    </select>
                    <select
                        value={jobTestId}
                        onChange={(e) => setJobTestId(e.target.value)}
                        aria-label="Step 2 test"
                        className="rounded-xl border border-gray-200 px-3 py-3 text-sm"
                    >
                        <option value="">
                            {jobTests.length === 0 ? "Step 2 test: none yet (make a Job test in Tests)" : "Step 2 test: choose later"}
                        </option>
                        {jobTests.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.title} — {t.questionCount} questions, {t.durationMinutes} min
                                {t.uploadedQuestions < t.questionCount ? ` (only ${t.uploadedQuestions} uploaded)` : ""}
                            </option>
                        ))}
                    </select>
                    <div className="grid grid-cols-2 gap-3">
                        <select
                            value={workMode}
                            onChange={(e) => setWorkMode(e.target.value)}
                            className="rounded-xl border border-gray-200 px-3 py-3 text-sm"
                        >
                            <option value="On-site">On-site</option>
                            <option value="Hybrid">Hybrid</option>
                            <option value="Remote">Remote</option>
                        </select>
                        <select
                            value={employmentType}
                            onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                            className="rounded-xl border border-gray-200 px-3 py-3 text-sm"
                        >
                            <option value="FULL_TIME">Full-time</option>
                            <option value="INTERNSHIP">Internship</option>
                            <option value="CONTRACT">Contract</option>
                            <option value="PART_TIME">Part-time</option>
                        </select>
                    </div>
                    <input
                        value={experienceRequired}
                        onChange={(e) => setExperienceRequired(e.target.value)}
                        placeholder="Experience (e.g., 1 - 3 years)"
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <input
                            value={salaryRange}
                            onChange={(e) => setSalaryRange(e.target.value)}
                            placeholder="Salary / Stipend (optional)"
                            className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                        />
                        <input
                            type="date"
                            value={applicationDeadline}
                            onChange={(e) => setApplicationDeadline(e.target.value)}
                            className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                        />
                    </div>
                </div>

                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="About the role & responsibilities (like a LinkedIn job post)..."
                    rows={4}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <textarea
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Key skills & qualifications (e.g., DGCA RPC, PX4/ArduPilot, Spring Boot, etc.)"
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <button
                    type="submit"
                    disabled={posting}
                    className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {posting ? "Publishing..." : "Publish Job Post"}
                </button>
                <p className="text-xs text-gray-500">
                    All app users with notifications on get a push about this job as soon as you publish it.
                </p>
            </form>}

            {/* Published Jobs Reusable Table */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-gray-900">
                        {viewMode === "live" ? "Published Jobs" : "Archived Jobs"}
                    </h2>
                    {viewMode === "archived" && (
                        <button
                            type="button"
                            onClick={() => setViewMode("live")}
                            className="rounded-lg bg-gray-500 px-4 py-2 text-sm font-medium text-white hover:bg-gray-600"
                        >
                            ← Back to Jobs
                        </button>
                    )}
                </div>
                <Table<JobPostingItem>
                    key={viewMode}
                    mode="client"
                    data={jobs}
                    columns={columns}
                    rowKey={(row) => String(row.id)}
                    dateFilterAccessor="createdAt"
                    loading={loading}
                    onRefresh={loadJobs}
                    onDeleteRow={canDelete ? handleDeleteJobRow : undefined}
                    showRowActions
                    tableActionFeatures={{
                        showImport: false,
                        showExport: false,
                        showArchive: viewMode === "live" && canUpdate,
                    }}
                    onArchiveSelected={viewMode === "live" && canUpdate ? handleArchiveSelected : undefined}
                    onShowArchive={() => setViewMode("archived")}
                    renderRowActions={(row) => (
                        <div className="flex items-center gap-2">
                            {viewMode === "archived" && canUpdate && (
                                <button
                                    type="button"
                                    onClick={() => handleRestoreJob(row)}
                                    className="rounded-lg bg-green-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-600"
                                >
                                    Restore
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setViewingJob(row)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                title="View Job Details"
                            >
                                <Eye size={14} />
                                View
                            </button>
                            {canUpdate && viewMode === "live" && (
                                <button
                                    type="button"
                                    onClick={() => setEditingJob(row)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                    title="Edit Job"
                                >
                                    <Pencil size={14} />
                                    Edit
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => openApplicants(row)}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                            >
                                <Users size={14} />
                                Applicants ({row.applicantCount})
                            </button>
                            {canUpdate && viewMode === "live" && categories.length > 0 && (
                                <select
                                    value={row.categoryId ?? ""}
                                    onChange={(e) => handleCategoryChange(row, e.target.value)}
                                    aria-label={`Category of ${row.title}`}
                                    className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs text-gray-700"
                                >
                                    <option value="">No category</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                            )}
                            {canUpdate && viewMode === "live" && (
                                <button
                                    type="button"
                                    onClick={() => handleToggleJobStatus(row)}
                                    className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    {row.status === "OPEN" ? "Close" : "Reopen"}
                                </button>
                            )}
                            {canDelete && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            await handleDeleteJobRow(row);
                                            toast.success("Job removed");
                                        } catch (err) {
                                            toast.error(getErrorMessage(err));
                                        }
                                    }}
                                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                    title="Delete Job"
                                >
                                    <Trash2 size={15} />
                                </button>
                            )}
                        </div>
                    )}
                />
            </section>

            {canUpdate && editingJob && (
                <EditJobModal
                    key={editingJob.id}
                    job={editingJob}
                    categories={categories}
                    jobTests={jobTests}
                    onClose={() => setEditingJob(null)}
                    onSaved={(updated) => {
                        setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
                        setEditingJob(null);
                    }}
                />
            )}

            {/* Full Job Details Modal */}
            <Modal
                open={Boolean(viewingJob)}
                title={viewingJob?.title || "Job Details"}
                onClose={() => setViewingJob(null)}
                size="lg"
            >
                {viewingJob && (
                    <div className="space-y-4 max-h-[75vh] overflow-y-auto text-sm">
                        <div className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3 text-xs">
                            <div>
                                <span className="font-semibold text-gray-500">Department: </span>
                                <span className="text-gray-900">{viewingJob.department || "-"}</span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-500">Location & Mode: </span>
                                <span className="text-gray-900">
                                    {viewingJob.location} · {viewingJob.workMode}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-500">Type: </span>
                                <span className="text-gray-900">
                                    {viewingJob.employmentType.replace("_", " ")}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-500">Experience: </span>
                                <span className="text-gray-900">{viewingJob.experienceRequired || "-"}</span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-500">Salary / CTC: </span>
                                <span className="text-gray-900">{viewingJob.salaryRange || "-"}</span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-500">Deadline: </span>
                                <span className="text-gray-900">{viewingJob.applicationDeadline || "-"}</span>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-semibold text-gray-900 mb-1">Job Description</h4>
                            <p className="whitespace-pre-line text-gray-700 leading-relaxed">
                                {viewingJob.description}
                            </p>
                        </div>

                        {viewingJob.requirements && (
                            <div>
                                <h4 className="font-semibold text-gray-900 mb-1">Requirements & Skills</h4>
                                <p className="whitespace-pre-line text-gray-700 leading-relaxed">
                                    {viewingJob.requirements}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Applicants Modal */}
            <Modal
                open={Boolean(selectedJobForApps)}
                title={`Applicants — ${selectedJobForApps?.title || ""}`}
                onClose={() => setSelectedJobForApps(null)}
                size="lg"
            >
                {loadingApps ? (
                    <p className="text-sm text-gray-500 py-4">Loading applicants...</p>
                ) : applications.length === 0 ? (
                    <p className="text-sm text-gray-500 py-4">No applications yet.</p>
                ) : (
                    <div className="divide-y max-h-[70vh] overflow-y-auto">
                        {applications.map((app) => (
                            <div
                                key={app.id}
                                className="py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                                <div>
                                    <p className="font-semibold text-sm text-gray-900">
                                        {app.applicantName}{" "}
                                        <span className="text-xs font-normal text-gray-500">
                                            ({app.applicantGender})
                                        </span>
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {app.applicantEmail} · {app.applicantMobile}
                                    </p>
                                    {app.portfolioUrl && (
                                        <a
                                            href={app.portfolioUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-xs text-blue-600 underline"
                                        >
                                            {app.portfolioUrl}
                                        </a>
                                    )}
                                    {app.coverNote && (
                                        <p className="mt-1 text-xs text-gray-700">{app.coverNote}</p>
                                    )}
                                </div>

                                <HiringSteps
                                    app={app}
                                    hasTest={Boolean(selectedJobForApps?.jobTestId)}
                                    canUpdate={canUpdate}
                                    busy={stageBusyId === app.id}
                                    onDecide={(stage, result) => handleStage(app, stage, result)}
                                />

                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            window.open(
                                                app.resumeViewUrl,
                                                "_blank",
                                                "noopener,noreferrer"
                                            )
                                        }
                                        className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                    >
                                        <Download size={14} />
                                        View Resume ({app.resumeOriginalName})
                                    </button>

                                    {canUpdate && (
                                        <select
                                            value={app.status}
                                            onChange={(e) =>
                                                onStatusChange(app, e.target.value as ApplicationStatus)
                                            }
                                            className="rounded-xl border border-gray-200 px-2.5 py-2 text-xs font-medium"
                                        >
                                            <option value="APPLIED">APPLIED</option>
                                            <option value="SHORTLISTED">SHORTLISTED</option>
                                            <option value="REJECTED">REJECTED</option>
                                            <option value="HIRED">HIRED</option>
                                        </select>
                                    )}

                                    {canUpdate && app.status === "SHORTLISTED" && (
                                        <button
                                            type="button"
                                            onClick={() => openInterviewMailModal(app)}
                                            className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600"
                                        >
                                            {app.interviewMailSentAt ? "Resend Interview Mail" : "Schedule & Send Mail"}
                                        </button>
                                    )}

                                    {canUpdate && app.status === "HIRED" && app.inPerson === "PASSED" && (
                                        <button
                                            type="button"
                                            onClick={() => openSelectionMailModal(app)}
                                            className="rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700"
                                        >
                                            {app.selectionMailSentAt ? "Resend Selection Mail" : "Send Selection Mail 🎉"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Modal>

            {/* Schedule Interview & Send Mail Modal */}
            <Modal
                open={canUpdate && Boolean(mailTargetApp)}
                title={`${isSelectionMail ? "Send Selection Mail" : "Schedule Interview & Send Mail"} — ${mailTargetApp?.applicantName || ""}`}
                onClose={() => setMailTargetApp(null)}
                size="md"
            >
                {mailTargetApp && (
                    <form onSubmit={handleSendInterviewMail} className="space-y-4 text-sm">
                        <p className="text-xs text-gray-500">
                            Recipient: <span className="font-semibold text-gray-800">{mailTargetApp.applicantEmail}</span>
                        </p>

                        {isSelectionMail ? (
                            <p className="rounded-xl bg-green-50 px-3 py-2 text-xs text-green-800">
                                All 3 steps cleared. This mail tells the candidate they are selected and when and where to join.
                            </p>
                        ) : (
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Email Template</label>
                            <select
                                value={templateType}
                                onChange={(e) => setTemplateType(e.target.value as any)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            >
                                <option value="SHORTLIST_INTERVIEW">Shortlisted — Next Round Interview</option>
                                <option value="TECHNICAL_ROUND">Technical Interview Round</option>
                                <option value="HR_INTERVIEW">HR & Culture Round</option>
                            </select>
                        </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">{isSelectionMail ? "Joining Date *" : "Interview Date *"}</label>
                                <input
                                    type="date"
                                    value={interviewDate}
                                    onChange={(e) => setInterviewDate(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">{isSelectionMail ? "Reporting Time *" : "Interview Time *"}</label>
                                <input
                                    value={interviewTime}
                                    onChange={(e) => setInterviewTime(e.target.value)}
                                    placeholder="e.g., 10:30 AM IST"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                                />
                            </div>
                        </div>

                        {isSelectionMail ? (
                            <>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">Work Location</label>
                                    <input
                                        value={interviewMode}
                                        onChange={(e) => setInterviewMode(e.target.value)}
                                        placeholder="e.g., Vayuratha office, Salem"
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">Joining Details (optional)</label>
                                    <textarea
                                        value={interviewDetails}
                                        onChange={(e) => setInterviewDetails(e.target.value)}
                                        rows={3}
                                        placeholder="Salary, reporting manager, documents to bring..."
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                                    />
                                </div>
                            </>
                        ) : (
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">Mode</label>
                                <select
                                    value={interviewMode}
                                    onChange={(e) => setInterviewMode(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                                >
                                    <option value="ONLINE">Online (Meet / Zoom)</option>
                                    <option value="IN_PERSON">In-Person (Office)</option>
                                    <option value="PHONE">Phone Call</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">Meet Link / Location</label>
                                <input
                                    value={interviewDetails}
                                    onChange={(e) => setInterviewDetails(e.target.value)}
                                    placeholder="Meet link or Chennai office"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                                />
                            </div>
                        </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Additional Notes (optional)</label>
                            <textarea
                                value={extraNotes}
                                onChange={(e) => setExtraNotes(e.target.value)}
                                rows={2}
                                placeholder="Carry ID proof / portfolio / coding test notes..."
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setMailTargetApp(null)}
                                className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={sendingMail}
                                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {sendingMail ? "Sending..." : isSelectionMail ? "Send Selection Mail" : "Send Interview Mail"}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>
        </main>
    );
}