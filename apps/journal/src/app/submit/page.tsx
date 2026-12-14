"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/shared/api-client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/shared/utils";

interface CoAuthor {
  name: string;
  email: string;
  affiliation: string;
  orcid: string;
}

export default function SubmitPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: "",
    articleType: "RESEARCH_ARTICLE",
    abstract: "",
    keywords: "",
    coverLetter: "",
    conflictOfInterest: "The authors declare that there are no conflicts of interest regarding the publication of this manuscript.",
    fundingInfo: "This research received no specific grant from any funding agency in the public, commercial, or not-for-profit sectors.",
    ethicsApproval: "",
    dataAvailability: "Data sharing is not applicable to this article or data are available upon reasonable request from the corresponding author.",
    doubleBlindConfirmed: false,
    apcAgreed: false,
    noRefundAgreed: false,
  });

  const [coAuthors, setCoAuthors] = useState<CoAuthor[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [titlePageFile, setTitlePageFile] = useState<File | null>(null);
  const [coverLetterFile, setCoverLetterFile] = useState<File | null>(null);
  const [dataAppendixFile, setDataAppendixFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  const abstractCount = formData.abstract.trim().length;
  const titleCount = formData.title.trim().length;
  const isAuthor = userRole === "AUTHOR" || userRole === "EDITOR" || userRole === "ADMIN" || userRole === "SUPER_ADMIN";

  const submitReady =
    titleCount >= 3 &&
    abstractCount >= 50 &&
    !!file &&
    !!titlePageFile &&
    !!coverLetterFile &&
    formData.doubleBlindConfirmed &&
    formData.apcAgreed &&
    formData.noRefundAgreed &&
    isAuthenticated &&
    isAuthor;

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      try {
        const response = await apiRequest<{
          user: { id: string; role: string } | null;
        }>("/api/auth/me");
        if (!cancelled) {
          setIsAuthenticated(Boolean(response.user));
          setUserRole(response.user?.role || null);
        }
      } catch {
        if (!cancelled) {
          setIsAuthenticated(false);
          setUserRole(null);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddCoAuthor = () => {
    setCoAuthors((prev) => [
      ...prev,
      { name: "", email: "", affiliation: "", orcid: "" },
    ]);
  };

  const handleRemoveCoAuthor = (index: number) => {
    setCoAuthors((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCoAuthorChange = (
    index: number,
    field: keyof CoAuthor,
    value: string,
  ) => {
    setCoAuthors((prev) =>
      prev.map((author, i) =>
        i === index ? { ...author, [field]: value } : author,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (!file) {
        throw new Error("Please upload your anonymized manuscript file.");
      }

      if (!titlePageFile) {
        throw new Error("Please upload your Title Page file.");
      }

      if (!coverLetterFile) {
        throw new Error("Please upload your Cover Letter file.");
      }

      if (!formData.doubleBlindConfirmed) {
        throw new Error(
          "You must confirm that the manuscript file has been anonymized for double-blind review.",
        );
      }

      if (!formData.apcAgreed || !formData.noRefundAgreed) {
        throw new Error(
          "You must agree to the Article Processing Charge (APC) and acknowledge the non-refundable terms.",
        );
      }

      const uploadSubmissionFile = async (
        selectedFile: File,
        kind: "manuscript" | "title-page" | "cover-letter" | "data-appendix",
        label: string,
      ) => {
        const uploadForm = new FormData();
        uploadForm.append("file", selectedFile);
        uploadForm.append("kind", kind);
        const uploadResponse = await fetch("/api/uploads/manuscript", {
          method: "POST",
          body: uploadForm,
        });

        const uploadJson = await uploadResponse.json();
        if (!uploadResponse.ok) {
          throw new Error(uploadJson.error || `Failed to upload ${label}`);
        }
        return uploadJson.file.url as string;
      };

      // Step 1: Upload required and optional submission files in parallel
      const [manuscriptUrl, titlePageUrl, coverLetterUrl, dataAppendixUrl] =
        await Promise.all([
          uploadSubmissionFile(file, "manuscript", "manuscript file"),
          uploadSubmissionFile(titlePageFile, "title-page", "title page file"),
          uploadSubmissionFile(
            coverLetterFile,
            "cover-letter",
            "cover letter file",
          ),
          dataAppendixFile
            ? uploadSubmissionFile(
                dataAppendixFile,
                "data-appendix",
                "data appendix file",
              )
            : Promise.resolve(undefined),
        ]);

      // Step 2: Build submission payload
      const keywordsArray = formData.keywords
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k.length > 0);

      const validCoAuthors = coAuthors
        .map((ca) => ({
          name: ca.name.trim(),
          email: ca.email.trim(),
          affiliation: ca.affiliation.trim(),
          orcid: ca.orcid.trim() || undefined,
        }))
        .filter((ca) => ca.name && ca.email && ca.affiliation);

      const payload = {
        title: formData.title.trim(),
        articleType: formData.articleType,
        abstract: formData.abstract.trim(),
        keywords: keywordsArray,
        fileUrl: manuscriptUrl,
        titlePageUrl,
        coverLetterUrl,
        dataAppendixUrl,
        coverLetter: formData.coverLetter.trim() || undefined,
        conflictOfInterest: formData.conflictOfInterest.trim() || undefined,
        fundingInfo: formData.fundingInfo.trim() || undefined,
        ethicsApproval: formData.ethicsApproval.trim() || undefined,
        dataAvailability: formData.dataAvailability.trim() || undefined,
        coAuthors: validCoAuthors.length > 0 ? validCoAuthors : undefined,
        doubleBlindConfirmed: formData.doubleBlindConfirmed,
        apcAgreed: formData.apcAgreed,
        noRefundAgreed: formData.noRefundAgreed,
      };

      await apiRequest("/api/manuscripts", "POST", payload);
      setSuccess("Manuscript submitted successfully! Redirecting to dashboard...");

      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (err: unknown) {
      const message = getErrorMessage(err, "Failed to submit manuscript");

      if (message.includes("Unauthorized")) {
        setError("You must be logged in to submit.");
        setTimeout(() => router.push("/auth/login"), 2000);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Submit Manuscript"
        description={
          <>
            Share your research in psychology and behavioural sciences with the
            Etthos Journal <span className="lowercase text-[0.85em]">of</span>{" "}
            Health, Behavior and Applied Psychology.
          </>
        }
      />

      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-3xl rounded-[1.75rem] border border-border bg-card p-8 shadow-[0_20px_60px_-48px_rgba(19,34,56,0.42)]">
          <div className="mb-8 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.32em] text-secondary">
              Submission Portal
            </p>
            <h2 className="font-serif text-3xl font-bold text-primary">
              Prepare your manuscript for editorial review
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Please complete all required fields and declarations below according to
              the journal&apos;s double-blind submission guidelines.
            </p>
          </div>

          {success && (
            <div className="mb-6 rounded-2xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {error && (
            <div className="mb-6 rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Article Type */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-primary">
                Article Type
              </label>
              <select
                className="w-full px-4 py-3 rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                value={formData.articleType}
                onChange={(e) =>
                  setFormData({ ...formData, articleType: e.target.value })
                }
              >
                <option value="RESEARCH_ARTICLE">Research Article</option>
                <option value="REVIEW_ARTICLE">Review Article</option>
                <option value="CASE_STUDY">Case Study</option>
                <option value="SHORT_COMMUNICATION">Short Communication</option>
                <option value="EDITORIAL">Editorial</option>
                <option value="LETTER_TO_EDITOR">Letter to the Editor</option>
                <option value="BOOK_REVIEW">Book Review</option>
              </select>
            </div>

            {/* 2. Manuscript Title */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-primary">
                Manuscript Title *
              </label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Enter the full title of your manuscript"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Use the final scholarly title that should appear in editorial records.
              </p>
            </div>

            {/* 3. Abstract */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label className="block text-sm font-semibold text-primary">
                  Abstract *
                </label>
                <span className="text-xs text-muted-foreground">
                  {abstractCount}/50 minimum
                </span>
              </div>
              <textarea
                required
                rows={6}
                className="w-full px-4 py-3 rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-primary text-sm leading-relaxed"
                value={formData.abstract}
                onChange={(e) =>
                  setFormData({ ...formData, abstract: e.target.value })
                }
                placeholder="Provide a structured summary of your research (Background, Methods, Results, Conclusion)..."
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Minimum 50 characters. Reviewers evaluate this abstract before accepting the assignment.
              </p>
            </div>

            {/* 4. Keywords */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-primary">
                Keywords
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                value={formData.keywords}
                onChange={(e) =>
                  setFormData({ ...formData, keywords: e.target.value })
                }
                placeholder="e.g. Cognitive Psychology, Behavioral Therapy, Mental Health (comma-separated)"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Separate 3–6 keywords with commas to help find matching reviewers.
              </p>
            </div>

            {/* 5. Co-Authors Section */}
            <div className="rounded-2xl border border-border/80 bg-[hsl(var(--paper)/0.5)] p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-medium text-primary text-sm">
                    Co-Authors (Optional)
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Add any contributing authors. The submitting account is primary/corresponding author.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddCoAuthor}
                  className="text-xs"
                >
                  + Add Co-Author
                </Button>
              </div>

              {coAuthors.length > 0 && (
                <div className="space-y-3 mt-4">
                  {coAuthors.map((author, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-border bg-card p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                          Co-Author #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCoAuthor(index)}
                          className="text-xs text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Full Name *"
                          className="px-3 py-2 text-sm rounded-md border border-input bg-background"
                          value={author.name}
                          onChange={(e) =>
                            handleCoAuthorChange(index, "name", e.target.value)
                          }
                        />
                        <input
                          type="email"
                          placeholder="Email *"
                          className="px-3 py-2 text-sm rounded-md border border-input bg-background"
                          value={author.email}
                          onChange={(e) =>
                            handleCoAuthorChange(index, "email", e.target.value)
                          }
                        />
                        <input
                          type="text"
                          placeholder="Institution / Affiliation *"
                          className="px-3 py-2 text-sm rounded-md border border-input bg-background"
                          value={author.affiliation}
                          onChange={(e) =>
                            handleCoAuthorChange(
                              index,
                              "affiliation",
                              e.target.value,
                            )
                          }
                        />
                        <input
                          type="text"
                          placeholder="ORCID iD (optional)"
                          className="px-3 py-2 text-sm rounded-md border border-input bg-background"
                          value={author.orcid}
                          onChange={(e) =>
                            handleCoAuthorChange(index, "orcid", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 6. Declarations & Statements */}
            <div className="rounded-2xl border border-border/80 bg-[hsl(var(--paper)/0.5)] p-5 space-y-4">
              <h4 className="font-medium text-primary text-sm">
                Declarations & Ethical Disclosures
              </h4>

              <div>
                <label className="mb-1 block text-xs font-semibold text-primary">
                  Ethics Approval & Informed Consent Statement
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background"
                  value={formData.ethicsApproval}
                  onChange={(e) =>
                    setFormData({ ...formData, ethicsApproval: e.target.value })
                  }
                  placeholder="e.g. Approved by the Institutional Ethics Committee (Ref: IEC/2026/04). Informed consent was obtained from all participants."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-primary">
                  Conflict of Interest Declaration
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background"
                  value={formData.conflictOfInterest}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      conflictOfInterest: e.target.value,
                    })
                  }
                  placeholder="State any financial, commercial, or personal conflicts of interest, or declare 'None'."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-primary">
                  Funding Disclosure
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background"
                  value={formData.fundingInfo}
                  onChange={(e) =>
                    setFormData({ ...formData, fundingInfo: e.target.value })
                  }
                  placeholder="Detail grant numbers and funding bodies, or state 'No external funding was received'."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-primary">
                  Data Availability Statement
                </label>
                <textarea
                  rows={2}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background"
                  value={formData.dataAvailability}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      dataAvailability: e.target.value,
                    })
                  }
                  placeholder="e.g. Data are available from the authors upon reasonable request, or deposited in Zenodo/OSF."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-primary">
                  Cover Letter (Optional)
                </label>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background"
                  value={formData.coverLetter}
                  onChange={(e) =>
                    setFormData({ ...formData, coverLetter: e.target.value })
                  }
                  placeholder="Confidential remarks or rationale to the handling editor..."
                />
              </div>
            </div>

            {/* 7. Submission Files Upload */}
            <div className="space-y-5 rounded-2xl border border-border/80 bg-[hsl(var(--paper)/0.5)] p-5">
              <h4 className="font-medium text-primary text-sm">
                Submission Files
              </h4>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-primary">
                  Anonymized Manuscript File *
                </label>
                <div className="rounded-xl border border-secondary/20 bg-secondary/5 p-3 mb-2 text-xs text-muted-foreground">
                  <strong className="text-secondary block font-medium mb-0.5">
                    Double-Blind Peer Review Requirement:
                  </strong>
                  Ensure this file has <strong>no author names</strong>, affiliations,
                  contact details, or identifying acknowledgments. Upload PDF, DOC, or DOCX (up to 10MB).
                </div>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  required
                  className="w-full rounded-md border border-input bg-background px-4 py-3 focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                {file && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Selected: {file.name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-primary">
                  Title Page *
                </label>
                <p className="mb-2 text-xs text-muted-foreground">
                  Include full author names, affiliations, corresponding author contact details, and acknowledgments. Kept confidential from reviewers (visible to Editors/Admins only). PDF, DOC, or DOCX (up to 10MB).
                </p>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  required
                  className="w-full rounded-md border border-input bg-background px-4 py-3 focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                  onChange={(e) => setTitlePageFile(e.target.files?.[0] || null)}
                />
                {titlePageFile && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Selected: {titlePageFile.name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-primary">
                  Cover Letter File *
                </label>
                <p className="mb-2 text-xs text-muted-foreground">
                  Formal cover letter addressed to the Editor-in-Chief. Kept confidential from reviewers. PDF, DOC, or DOCX (up to 10MB).
                </p>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  required
                  className="w-full rounded-md border border-input bg-background px-4 py-3 focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                  onChange={(e) => setCoverLetterFile(e.target.files?.[0] || null)}
                />
                {coverLetterFile && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Selected: {coverLetterFile.name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-primary">
                  Data Appendix / Supplementary File (Optional)
                </label>
                <p className="mb-2 text-xs text-muted-foreground">
                  Attach supporting datasets, tables, or supplementary materials. Ensure no identifying author details if meant for peer review. XLSX, PDF, DOC, or DOCX (up to 10MB).
                </p>
                <input
                  type="file"
                  accept=".xlsx,.pdf,.doc,.docx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="w-full rounded-md border border-input bg-background px-4 py-3 focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                  onChange={(e) => setDataAppendixFile(e.target.files?.[0] || null)}
                />
                {dataAppendixFile && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Selected: {dataAppendixFile.name}
                  </p>
                )}
              </div>
            </div>

            {/* 8. Mandatory Policy Checkboxes */}
            <div className="space-y-3 rounded-2xl border border-border/80 bg-[hsl(var(--paper)/0.3)] p-5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  checked={formData.doubleBlindConfirmed}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      doubleBlindConfirmed: e.target.checked,
                    })
                  }
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-primary font-medium">Double-Blind Confirmation:</strong>{" "}
                  I confirm that all identifying author and institution details have been stripped
                  from the uploaded manuscript file in compliance with the double-blind review policy.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  checked={formData.apcAgreed}
                  onChange={(e) =>
                    setFormData({ ...formData, apcAgreed: e.target.checked })
                  }
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-primary font-medium">Article Processing Charge (APC):</strong>{" "}
                  I agree to the Article Processing Charge schedule listed on the journal website
                  upon editorial acceptance of this manuscript.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  checked={formData.noRefundAgreed}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      noRefundAgreed: e.target.checked,
                    })
                  }
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-primary font-medium">Non-Refundable Policy:</strong>{" "}
                  I understand and acknowledge that all journal fees and article processing charges are
                  strictly non-refundable under all circumstances once editorial processing begins.
                </span>
              </label>
            </div>

            <div className="pt-4">
              <Button
                type="submit"
                disabled={
                  loading ||
                  !submitReady ||
                  authLoading ||
                  !isAuthenticated ||
                  !isAuthor
                }
                className="h-12 w-full text-base font-semibold"
              >
                {loading ? "Submitting Manuscript..." : "Submit Manuscript for Review"}
              </Button>
              {!authLoading && !isAuthenticated ? (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Login or signup first to submit your manuscript.{" "}
                  <Link
                    href="/auth/login"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    Login
                  </Link>{" "}
                  or{" "}
                  <Link
                    href="/auth/signup"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    Signup
                  </Link>
                  .
                </p>
              ) : !authLoading && isAuthenticated && !isAuthor ? (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Only accounts with author permissions can submit manuscripts.
                </p>
              ) : !submitReady ? (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Please complete the title, abstract (50+ chars), attach the manuscript, title page, and cover letter files, and accept all required policy checkboxes to proceed.
                </p>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
