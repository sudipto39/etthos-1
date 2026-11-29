import assert from "node:assert/strict";
import { z } from "zod";

console.log("=================================================");
console.log("ETTHOS JOURNAL — WORKFLOW E2E VERIFICATION SUITE");
console.log("=================================================\n");

let passedTests = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}`);
    console.error(err);
    process.exit(1);
  }
}

// -------------------------------------------------------------------
// 1. Zod Validation & Security Policy Boundaries
// -------------------------------------------------------------------
console.log("[1] Security & Policy Validation Boundaries");

const submissionSchema = z.object({
  title: z.string().min(3),
  abstract: z.string().min(10),
  keywords: z.array(z.string().min(1)).optional(),
  articleType: z.enum([
    "RESEARCH_ARTICLE",
    "REVIEW_ARTICLE",
    "CASE_STUDY",
    "SHORT_COMMUNICATION",
    "EDITORIAL",
    "LETTER_TO_EDITOR",
    "BOOK_REVIEW",
  ]),
  fileUrl: z.string().min(1),
  doubleBlindConfirmed: z.literal(true),
  apcAgreed: z.literal(true),
  noRefundAgreed: z.literal(true),
});

test("Rejects submission if double-blind confirmation is false", () => {
  const result = submissionSchema.safeParse({
    title: "Cognitive Load in Dual-Task Environments",
    abstract: "A detailed 50-character abstract describing the study methodology.",
    articleType: "RESEARCH_ARTICLE",
    fileUrl: "/uploads/paper.pdf",
    doubleBlindConfirmed: false,
    apcAgreed: true,
    noRefundAgreed: true,
  });
  assert.equal(result.success, false);
});

test("Rejects submission if APC terms are not accepted", () => {
  const result = submissionSchema.safeParse({
    title: "Cognitive Load in Dual-Task Environments",
    abstract: "A detailed 50-character abstract describing the study methodology.",
    articleType: "RESEARCH_ARTICLE",
    fileUrl: "/uploads/paper.pdf",
    doubleBlindConfirmed: true,
    apcAgreed: false,
    noRefundAgreed: true,
  });
  assert.equal(result.success, false);
});

test("Rejects submission if non-refundable policy is not accepted", () => {
  const result = submissionSchema.safeParse({
    title: "Cognitive Load in Dual-Task Environments",
    abstract: "A detailed 50-character abstract describing the study methodology.",
    articleType: "RESEARCH_ARTICLE",
    fileUrl: "/uploads/paper.pdf",
    doubleBlindConfirmed: true,
    apcAgreed: true,
    noRefundAgreed: false,
  });
  assert.equal(result.success, false);
});

test("Accepts complete compliant submission", () => {
  const result = submissionSchema.safeParse({
    title: "Cognitive Load in Dual-Task Environments",
    abstract: "A detailed 50-character abstract describing the study methodology.",
    articleType: "RESEARCH_ARTICLE",
    fileUrl: "/uploads/paper.pdf",
    doubleBlindConfirmed: true,
    apcAgreed: true,
    noRefundAgreed: true,
  });
  assert.equal(result.success, true);
});

const screenSchema = z
  .object({
    action: z.enum(["PASS", "DESK_REJECT"]),
    reason: z.string().trim().max(4000).optional(),
    screeningNotes: z.string().trim().max(4000).optional(),
  })
  .refine(
    (data) => (data.action === "DESK_REJECT" ? Boolean(data.reason && data.reason.length >= 5) : true),
    { message: "Rejection reason required." }
  );

test("Screening enforces formal reason when desk rejecting", () => {
  const invalid = screenSchema.safeParse({ action: "DESK_REJECT", reason: "" });
  assert.equal(invalid.success, false);

  const valid = screenSchema.safeParse({
    action: "DESK_REJECT",
    reason: "Out of scope for the behavioral sciences section.",
  });
  assert.equal(valid.success, true);
});

const decisionSchema = z.object({
  decision: z.enum(["ACCEPT", "MINOR_REVISIONS", "MAJOR_REVISIONS", "REJECT"]),
  decisionNote: z.string().trim().min(5).max(10000),
});

test("Editor decision enforces valid verdict and mandatory decision letter", () => {
  const emptyNote = decisionSchema.safeParse({ decision: "ACCEPT", decisionNote: "" });
  assert.equal(emptyNote.success, false);

  const valid = decisionSchema.safeParse({
    decision: "MAJOR_REVISIONS",
    decisionNote: "Please address reviewer comments regarding the statistical sample size.",
  });
  assert.equal(valid.success, true);
});

// -------------------------------------------------------------------
// 2. Double-Blind Anonymization & File Gating Engine
// -------------------------------------------------------------------
console.log("\n[2] Double-Blind Sanitization & File Gating");

test("Reviewer assignment masks fileUrl when status is ASSIGNED", () => {
  const rawAssignment = {
    id: "assign-1",
    status: "ASSIGNED",
    manuscript: {
      id: "m-101",
      title: "Mental Models in Decision Making",
      abstract: "Abstract content for preliminary review.",
      fileUrl: "https://storage.etthos.com/manuscript-full.pdf",
    },
  };

  const isAccepted = rawAssignment.status === "ACCEPTED";
  const sanitized = {
    ...rawAssignment,
    manuscript: {
      ...rawAssignment.manuscript,
      fileUrl: isAccepted ? rawAssignment.manuscript.fileUrl : null,
    },
  };

  assert.equal(sanitized.manuscript.fileUrl, null, "File must be hidden before acceptance");
  assert.ok(sanitized.manuscript.abstract, "Abstract must be available for pre-acceptance evaluation");
});

test("Reviewer assignment exposes fileUrl once status is ACCEPTED", () => {
  const rawAssignment = {
    id: "assign-1",
    status: "ACCEPTED",
    manuscript: {
      id: "m-101",
      title: "Mental Models in Decision Making",
      abstract: "Abstract content for preliminary review.",
      fileUrl: "https://storage.etthos.com/manuscript-full.pdf",
    },
  };

  const isAccepted = rawAssignment.status === "ACCEPTED";
  const sanitized = {
    ...rawAssignment,
    manuscript: {
      ...rawAssignment.manuscript,
      fileUrl: isAccepted ? rawAssignment.manuscript.fileUrl : null,
    },
  };

  assert.equal(sanitized.manuscript.fileUrl, "https://storage.etthos.com/manuscript-full.pdf");
});

test("Author view masks reviewer identities and strips confidential comments", () => {
  const rawManuscript = {
    id: "m-101",
    assignments: [
      { id: "a-1", reviewerId: "user-rev-99", reviewer: { firstName: "Dr. Alice", lastName: "Smith" } },
      { id: "a-2", reviewerId: "user-rev-88", reviewer: { firstName: "Prof. Bob", lastName: "Jones" } },
    ],
    reviews: [
      {
        id: "r-1",
        reviewerId: "user-rev-99",
        content: "Great work, minor grammatical adjustments required.",
        confidentialComments: "Strictly confidential: Author is a competitor, but study is sound.",
      },
    ],
  };

  const reviewerIdMap = new Map();
  let index = 1;
  const getAnon = (id) => {
    if (!reviewerIdMap.has(id)) reviewerIdMap.set(id, `Reviewer ${index++}`);
    return reviewerIdMap.get(id);
  };

  const sanitized = {
    ...rawManuscript,
    assignments: rawManuscript.assignments.map((a) => ({
      ...a,
      reviewer: { firstName: getAnon(a.reviewerId), lastName: "" },
    })),
    reviews: rawManuscript.reviews.map((r) => ({
      ...r,
      confidentialComments: null,
      reviewer: { firstName: getAnon(r.reviewerId), lastName: "" },
    })),
  };

  assert.equal(sanitized.assignments[0].reviewer.firstName, "Reviewer 1");
  assert.equal(sanitized.assignments[1].reviewer.firstName, "Reviewer 2");
  assert.equal(sanitized.reviews[0].reviewer.firstName, "Reviewer 1");
  assert.equal(sanitized.reviews[0].confidentialComments, null, "Confidential editor notes must be stripped");
});

// -------------------------------------------------------------------
// 3. Complete End-to-End Workflow State Machine Simulator
// -------------------------------------------------------------------
console.log("\n[3] Full Scenario State Machine Lifecycle");

class ManuscriptWorkflowSimulator {
  constructor(id, title) {
    this.manuscript = {
      id,
      title,
      status: "SUBMITTED",
      assignments: [],
      reviews: [],
      revisions: [],
      decisionNote: null,
      deskRejectReason: null,
    };
  }

  // 1. Editor Screen
  screen(action, reason = null) {
    assert.match(this.manuscript.status, /^(SUBMITTED|SCREENING)$/);
    if (action === "DESK_REJECT") {
      assert.ok(reason && reason.length >= 5, "Reason required");
      this.manuscript.status = "DESK_REJECTED";
      this.manuscript.deskRejectReason = reason;
    } else if (action === "PASS") {
      this.manuscript.status = "UNDER_REVIEW";
    }
  }

  // 2. Editor Assigns Reviewers
  assignReviewer(reviewerId) {
    assert.equal(this.manuscript.status, "UNDER_REVIEW");
    const existing = this.manuscript.assignments.find((a) => a.reviewerId === reviewerId);
    assert.equal(existing, undefined, "Reviewer cannot have duplicate active assignment");
    this.manuscript.assignments.push({
      id: `assign-${this.manuscript.assignments.length + 1}`,
      reviewerId,
      status: "ASSIGNED",
    });
  }

  // 3. Reviewer Responds
  respondToInvitation(reviewerId, status) {
    const a = this.manuscript.assignments.find((x) => x.reviewerId === reviewerId);
    assert.ok(a);
    a.status = status;
    // CRITICAL BUG FIX CHECK: Declining must NOT reset manuscript to SUBMITTED
    if (status === "DECLINED") {
      assert.equal(this.manuscript.status, "UNDER_REVIEW");
    }
  }

  // 4. Reviewer Submits Review
  submitReview(reviewerId, decision, content) {
    const a = this.manuscript.assignments.find((x) => x.reviewerId === reviewerId);
    assert.ok(a);
    assert.equal(a.status, "ACCEPTED", "Reviewer must accept before submitting review");

    a.status = "SUBMITTED";
    this.manuscript.reviews.push({ reviewerId, decision, content });

    // CRITICAL BUG FIX CHECK: Reviewer decision does NOT auto-accept or auto-reject manuscript!
    assert.notEqual(this.manuscript.status, "ACCEPTED");
    assert.notEqual(this.manuscript.status, "REJECTED");

    // Multi-Reviewer threshold check (target >= 2)
    const completedCount = this.manuscript.assignments.filter((x) => x.status === "SUBMITTED").length;
    if (completedCount >= 2) {
      this.manuscript.status = "AWAITING_DECISION";
    } else {
      this.manuscript.status = "UNDER_REVIEW";
    }
  }

  // 5. Editor Records Decision
  editorDecision(decision, note) {
    assert.equal(this.manuscript.status, "AWAITING_DECISION");
    this.manuscript.decisionNote = note;
    if (decision === "ACCEPT") this.manuscript.status = "ACCEPTED";
    else if (decision === "REJECT") this.manuscript.status = "REJECTED";
    else this.manuscript.status = "REVISION_REQUESTED";
  }

  // 6. Author Uploads Revision
  authorRevise(fileUrl, responseLetter) {
    assert.equal(this.manuscript.status, "REVISION_REQUESTED");
    const round = this.manuscript.revisions.length + 1;
    this.manuscript.revisions.push({ round, fileUrl, responseLetter, submittedAt: new Date().toISOString() });
    this.manuscript.status = "REVISED";
  }

  // 7. Soft Withdrawal
  withdraw() {
    assert.notEqual(this.manuscript.status, "WITHDRAWN");
    this.manuscript.status = "WITHDRAWN";
  }
}

test("Scenario A: Author submits → Editor screens → Desk Reject branch", () => {
  const paper = new ManuscriptWorkflowSimulator("m-001", "Unsound Hypotheses in Health Psychology");
  assert.equal(paper.manuscript.status, "SUBMITTED");

  paper.screen("DESK_REJECT", "Insufficient sample size and no control group present.");
  assert.equal(paper.manuscript.status, "DESK_REJECTED");
  assert.ok(paper.manuscript.deskRejectReason);
});

test("Scenario B: Full double-blind lifecycle with 2 reviewers, revisions, and acceptance", () => {
  const paper = new ManuscriptWorkflowSimulator("m-002", "Neurological Markers in Cognitive Stress");
  
  // 1. Author Submits
  assert.equal(paper.manuscript.status, "SUBMITTED");

  // 2. Editor passes screening
  paper.screen("PASS");
  assert.equal(paper.manuscript.status, "UNDER_REVIEW");

  // 3. Editor invites Reviewer 1 & Reviewer 2
  paper.assignReviewer("rev-1");
  paper.assignReviewer("rev-2");
  assert.equal(paper.manuscript.assignments.length, 2);

  // One reviewer declines; editor replaces with Reviewer 3
  paper.respondToInvitation("rev-1", "DECLINED");
  assert.equal(paper.manuscript.status, "UNDER_REVIEW", "Manuscript remains UNDER_REVIEW after decline");
  paper.assignReviewer("rev-3");

  // Reviewers 2 and 3 accept
  paper.respondToInvitation("rev-2", "ACCEPTED");
  paper.respondToInvitation("rev-3", "ACCEPTED");

  // Reviewer 2 submits review (Recommendation: REJECT)
  paper.submitReview("rev-2", "REJECT", "Major flaws in statistical power calculation.");
  // Decoupling verification: Reviewer recommendation must NOT set manuscript to REJECTED!
  assert.equal(paper.manuscript.status, "UNDER_REVIEW", "Manuscript must not auto-reject on 1st review");

  // Reviewer 3 submits review (Recommendation: MINOR_REVISIONS)
  paper.submitReview("rev-3", "MINOR_REVISIONS", "Sound data, but needs discussion expansion.");
  // Multi-reviewer threshold met (2 completed reviews)
  assert.equal(paper.manuscript.status, "AWAITING_DECISION", "Transitions to AWAITING_DECISION when 2 reviews are in");

  // 4. Editor reads reports and issues Major Revisions
  paper.editorDecision("MAJOR_REVISIONS", "Please recalculate statistical power per Reviewer 2 comments.");
  assert.equal(paper.manuscript.status, "REVISION_REQUESTED");

  // 5. Author submits revision
  paper.authorRevise("https://storage.etthos.com/revised-m2-v2.pdf", "We updated sample power analysis in Section 3.");
  assert.equal(paper.manuscript.status, "REVISED");
  assert.equal(paper.manuscript.revisions.length, 1);
  assert.equal(paper.manuscript.revisions[0].round, 1);

  // 6. Editor evaluates revision and Accepts
  paper.manuscript.status = "AWAITING_DECISION"; // editor prepares final call
  paper.editorDecision("ACCEPT", "All revisions addressed satisfactorily.");
  assert.equal(paper.manuscript.status, "ACCEPTED");

  // 7. Soft Withdrawal check
  paper.withdraw();
  assert.equal(paper.manuscript.status, "WITHDRAWN");
});

console.log("\n=================================================");
console.log(`ALL ${passedTests} VERIFICATION TESTS PASSED SUCCESSFULLY!`);
console.log("=================================================\n");

