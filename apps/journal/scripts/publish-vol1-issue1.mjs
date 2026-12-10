import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JOURNAL_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(JOURNAL_ROOT, "../..");
const requireFromDb = createRequire(
  path.join(REPO_ROOT, "packages", "database", "package.json"),
);
const { PrismaClient } = requireFromDb("@prisma/client");
const PDF_PUBLIC_DIR = path.join(
  JOURNAL_ROOT,
  "public",
  "publications",
  "vol-1-issue-1",
);

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return;
  const candidates = [
    path.join(REPO_ROOT, "packages", "database", ".env"),
    path.join(JOURNAL_ROOT, ".env"),
    path.join(REPO_ROOT, ".env"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const content = fs.readFileSync(envPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key === "DATABASE_URL" && val) {
        process.env.DATABASE_URL = val;
        return;
      }
    }
  }
}

loadDatabaseUrl();
const prisma = new PrismaClient();

const AUTHORS = {
  priyanka: {
    firstName: "Priyanka",
    lastName: "",
    title: "Prof.",
    email: "pverma1@ggn.amity.edu",
    orcid: "0000-0002-3635-3612",
    affiliation: {
      institution: "Amity University Gurugram",
      department: "Amity Institute of Behavioural and Allied Sciences (AIBAS)",
      city: "Gurugram",
      state: "Haryana",
      country: "India",
      position: "Professor & Head of Department",
    },
  },
  vishalAnand: {
    firstName: "Vishal",
    lastName: "Anand",
    email: "vishal.anand@authors.etthosjournal.com",
    legacyEmails: ["anandvishal142@gmail.com"],
    orcid: "0009-0008-8400-4944",
    affiliation: {
      institution: "Amity University Gurugram",
      department: "Amity Institute of Behavioural and Allied Sciences (AIBAS)",
      city: "Gurugram",
      state: "Haryana",
      country: "India",
      position: "PhD Scholar",
    },
  },
  khushiRakhecha: {
    firstName: "Khushi",
    lastName: "Rakhecha",
    email: "khushi.rakhecha@authors.etthosjournal.com",
    affiliation: {
      institution: "Amity University Gurugram",
      department: null,
      city: "Gurugram",
      state: "Haryana",
      country: "India",
      position: "Undergraduate Student",
    },
  },
  garimaRanga: {
    firstName: "Garima",
    lastName: "Ranga",
    email: "garima.ranga@authors.etthosjournal.com",
    legacyEmails: ["garimaranga02@gmail.com"],
    orcid: "0009-0004-7349-3069",
    affiliation: {
      institution:
        "Institute of Human Behaviour and Allied Sciences (IHBAS)",
      department: "Department of Clinical Psychology",
      city: "Delhi",
      state: "Delhi",
      country: "India",
      position: "Lecturer and Clinical Psychologist",
    },
  },
  meenakshiYadav: {
    firstName: "Meenakshi",
    lastName: "Yadav",
    email: "meenakshi.yadav@authors.etthosjournal.com",
    affiliation: {
      institution: "Amity University Gurugram",
      department: "Amity Institute of Behavioural and Allied Sciences (AIBAS)",
      city: "Gurugram",
      state: "Haryana",
      country: "India",
      position: "PhD Scholar",
    },
  },
  alkaPandey: {
    firstName: "Alka",
    lastName: "Pandey",
    title: "Dr.",
    email: "alka.pandey@galgotiasuniversity.edu.in",
    legacyEmails: ["alka.tripathi86@gmail.com"],
    orcid: "0009-0007-6194-9470",
    affiliation: {
      institution: "Galgotias University",
      department: "School of Liberal Education",
      city: "Greater Noida",
      state: "Uttar Pradesh",
      country: "India",
      position: "Associate Professor",
    },
  },
  prathaSisodia: {
    firstName: "Pratha",
    lastName: "Sisodia",
    email: "pratha.sisodia@authors.etthosjournal.com",
    affiliation: {
      institution: "Galgotias University",
      department: "Department of Psychology",
      city: "Greater Noida",
      state: "Uttar Pradesh",
      country: "India",
      position:
        "Undergraduate Student (BA (Hons.) with Research in Psychology)",
    },
  },
  bhuvneshSharma: {
    firstName: "Bhuvnesh",
    lastName: "Sharma",
    email: "bhuvnesh.sharma@authors.etthosjournal.com",
    legacyEmails: ["bhuvnesh7098@gmail.com"],
    orcid: "0009-0002-0295-6041",
    affiliation: {
      institution: "Chandigarh University",
      department: "Department of Psychology",
      city: "Mohali",
      state: "Punjab",
      country: "India",
      position: "Postgraduate Student",
    },
  },
  shimiyaNesrin: {
    firstName: "Shimiya",
    lastName: "Nesrin",
    email: "shimiya.nesrin@authors.etthosjournal.com",
    legacyEmails: ["shimiyanesrin@gmail.com"],
    affiliation: {
      institution: "Lovely Professional University",
      department: null,
      city: "Punjab",
      state: "Punjab",
      country: "India",
      position: "Postgraduate Student (MA Applied Clinical Psychology)",
    },
  },
  ajitKumar: {
    firstName: "Ajit",
    lastName: "Kumar",
    email: "ajit.kumar@authors.etthosjournal.com",
    orcid: "0009-0003-0144-9627",
    affiliation: {
      institution: "Tilka Manjhi Bhagalpur University",
      department: "Department of Psychology",
      city: "Bhagalpur",
      state: "Bihar",
      country: "India",
      position: "PhD Research Scholar",
    },
  },
  ridaFatima: {
    firstName: "Rida",
    lastName: "Fatima",
    email: "rida.fatima@authors.etthosjournal.com",
    affiliation: {
      institution: "Amity University Gurugram",
      department: "Amity Institute of Behavioural and Allied Sciences (AIBAS)",
      city: "Gurugram",
      state: "Haryana",
      country: "India",
      position: "PhD Scholar",
    },
  },
  parulSharma: {
    firstName: "Parul",
    lastName: "Sharma",
    email: "parul.sharma@authors.etthosjournal.com",
    affiliation: {
      institution: "Galgotias University",
      department: "School of Liberal Education",
      city: "Greater Noida",
      state: "Uttar Pradesh",
      country: "India",
      position: "Undergraduate Research Scholar",
    },
  },
  karunaChaudhary: {
    firstName: "Karuna",
    lastName: "Chaudhary",
    email: "karuna.chaudhary@authors.etthosjournal.com",
    affiliation: {
      institution:
        "Guru Jambheshwar University of Science and Technology",
      department: null,
      city: "Hisar",
      state: "Haryana",
      country: "India",
      position: "Psychology Student",
    },
  },
};

const ARTICLES = [
  {
    serial: 1,
    slug: "cognitive-flexibility-perceived-social-support-rejection-sensitivity",
    title:
      "Cognitive Flexibility and Perceived Social Support in Relation to Rejection Sensitivity and Emotion Dysregulation Among Young Adults",
    type: "RESEARCH_ARTICLE",
    pageStart: 2,
    pageEnd: 10,
    submittedDate: "2026-07-25T00:00:00Z",
    acceptedDate: "2026-10-23T00:00:00Z",
    publishedDate: "2026-12-01T12:10:00Z",
    pdfFile:
      "01-cognitive-flexibility-perceived-social-support-rejection-sensitivity.pdf",
    keywords: [
      "cognitive flexibility",
      "perceived social support",
      "rejection sensitivity",
      "emotion dysregulation",
      "young adults",
      "India",
    ],
    abstract:
      "Background: Rejection sensitivity and emotion dysregulation are interpersonal and intrapersonal vulnerabilities that commonly emerge in young adulthood, yet they are rarely studied alongside the cognitive and social resources that may protect against them. Objective: We examined whether cognitive flexibility and perceived social support are uniquely associated with rejection sensitivity and emotion dysregulation, and whether rejection sensitivity adds to the explanation of emotion dysregulation. Method: In this cross-sectional online survey, 250 non-clinical young adults in India (aged 18–30; 127 women, 123 men) completed the Cognitive Flexibility Scale, the Multidimensional Scale of Perceived Social Support, the Adult Rejection Sensitivity Questionnaire, and the DERS-16. Data were analyzed with correlations, multiple regression, and independent-samples t-tests. Results: Cognitive flexibility and perceived social support together explained 27% of the variance in rejection sensitivity and 17% in emotion dysregulation. Cognitive flexibility was uniquely associated with both outcomes (β = −.38 and −.38). Perceived social support was uniquely associated with rejection sensitivity (β = −.22) but not with emotion dysregulation (β = −.07, 95% CI [−.19, .06]), although the two were correlated at zero order (r = −.23). Rejection sensitivity explained an additional 2.5% of the variance in emotion dysregulation. Women reported higher emotion dysregulation (d = 0.31), but this difference did not survive correction for multiple comparisons. Conclusions: Flexible thinking showed the most consistent association with both forms of vulnerability, whereas perceived support was linked more specifically to rejection-related concerns. Findings are correlational and self-reported and should be replicated with longitudinal designs.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Formal ethics approval for this study was obtained from the authors' department. Participants read a description of the study, were told that participation was voluntary, and provided informed consent before proceeding.",
    dataAvailability:
      "The data supporting the findings of this study are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "priyanka",
        isCorresponding: true,
        correspondingEmail: "pverma1@ggn.amity.edu",
        affiliationAtPublication:
          "Professor & Head of Department, Amity Institute of Behavioural and Allied Sciences (AIBAS), Amity University Gurugram, Haryana, India",
      },
      {
        key: "vishalAnand",
        isCorresponding: false,
        affiliationAtPublication:
          "PhD Scholar, Amity Institute of Behavioural and Allied Sciences (AIBAS), Amity University Gurugram, Haryana, India",
      },
      {
        key: "khushiRakhecha",
        isCorresponding: false,
        affiliationAtPublication:
          "Undergraduate Student, Amity University Gurugram, Haryana, India",
      },
    ],
  },
  {
    serial: 2,
    slug: "unpacking-social-media-mental-health-adolescence",
    title:
      "Unpacking the Social Media-Mental Relationship in Adolescence: A Systematic Review",
    type: "REVIEW_ARTICLE",
    pageStart: 11,
    pageEnd: 22,
    submittedDate: "2026-07-18T00:00:00Z",
    acceptedDate: "2026-10-18T00:00:00Z",
    publishedDate: "2026-12-01T12:09:00Z",
    pdfFile: "02-unpacking-social-media-mental-health-adolescence.pdf",
    keywords: [
      "social media",
      "adolescence",
      "depressive symptoms",
      "well-being",
      "within-person effects",
      "developmental windows",
      "systematic review",
    ],
    abstract:
      "Concern about social media and adolescent mental health has grown, yet most syntheses pool between-person correlations, which cannot show whether changes in an adolescent's own use precede changes in that adolescent's own mental health, on which platforms, or at which developmental stage. This systematic review followed the Preferred Reporting Items for Systematic Reviews and Meta-Analyses (PRISMA) 2020 guideline and was restricted to openly accessible sources found by general web search. Eligible studies involved participants aged 10 to 19 years, repeated measurement of social media usage and a mental health or well-being outcome, and a design permitting within-person inference, published between 2019 and October 2026. Five studies were included: two panel or cohort studies and three intensive longitudinal studies. Average associations between social media use and poorer mental health were small, and effects were heterogeneous in direction and size across adolescents, platforms, and developmental periods. Experience-sampling and diary studies showed marked person-to-person differences, and exploratory analysis suggested negative effects of TikTok, YouTube, and Instagram but positive or null effects of Snapchat and WhatsApp. In the most recent cohort study (1,195 adolescents), more than two hours of daily use was associated with small increases in later depressive symptoms and poor well-being, largest at ages 12 to 13 and for depressive symptoms in girls. Self-reported use, few studies, residual confounding, and a limited search preclude causal conclusions. Future work should combine objective usage logging, platform-level measurement, person-specific analyses, and evaluation of minimum-age legislation.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Ethics approval and informed consent were not required, as this study is a review and did not involve human participants or animals.",
    dataAvailability:
      "The search queries, the lists of included and excluded records, and the extracted data supporting this review are provided in the Methods and Procedures section and Appendix A (Tables A1–A3). Additional data is available from the corresponding author upon a reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "garimaRanga",
        isCorresponding: true,
        affiliationAtPublication:
          "Lecturer and Clinical Psychologist, Department of Clinical Psychology, Institute of Human Behaviour and Allied Sciences (IHBAS), Delhi, India",
      },
      {
        key: "meenakshiYadav",
        isCorresponding: false,
        affiliationAtPublication:
          "PhD Scholar, Amity Institute of Behavioural and Allied Sciences (AIBAS), Amity University Gurugram, Haryana, India",
      },
    ],
  },
  {
    serial: 3,
    slug: "effect-of-parental-neglect-on-adolescent-anxiety",
    title: "Effect of Parental Neglect on Adolescent Anxiety",
    type: "RESEARCH_ARTICLE",
    pageStart: 23,
    pageEnd: 32,
    submittedDate: "2026-06-13T00:00:00Z",
    acceptedDate: "2026-10-11T00:00:00Z",
    publishedDate: "2026-12-01T12:08:00Z",
    pdfFile: "03-effect-of-parental-neglect-on-adolescent-anxiety.pdf",
    keywords: [
      "parental neglect",
      "anxiety",
      "adolescents",
      "emotional neglect",
      "mental health",
    ],
    abstract:
      "Adolescence is a time of rapid change, and how emotionally present parents are during this period can have a real impact on a young person's mental health. This study looked at whether parental emotional neglect is linked to anxiety in adolescents, and whether boys and girls experience neglect differently. Eighty adolescents (35 boys and 45 girls) aged 13 and above were recruited from schools using convenience sampling. Parental neglect was measured with the Emotional Neglect Questionnaire (ENQ), and anxiety was assessed using the Generalized Anxiety Disorder Scale (GAD-7). The data were analyzed using descriptive statistics, Pearson's correlation, and an independent samples t-test. The results showed moderate levels of parental neglect (M = 11.77, SD = 2.81) and mild anxiety on average (M = 7.57, SD = 4.47). A weak positive correlation between neglect and anxiety was found (r = .128, p = .258), but it did not reach statistical significance. There was also no significant gender difference in neglect scores (t(78) = −0.57, p = .573). Although the findings were not statistically significant, the directional trend is consistent with attachment theory and underscores how important emotionally supportive parenting is. Implications for future research and family-focused interventions are discussed.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Formal ethics approval for this study was obtained from the authors' department. Informed consent was obtained from all participants, with parental consent obtained for those under 18 years of age.",
    dataAvailability:
      "The data supporting the findings of this study are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "alkaPandey",
        isCorresponding: true,
        correspondingEmail: "alka.pandey@galgotiasuniversity.edu.in",
        affiliationAtPublication:
          "Associate Professor, School of Liberal Education, Galgotias University, Greater Noida, Uttar Pradesh, India",
      },
      {
        key: "prathaSisodia",
        isCorresponding: false,
        affiliationAtPublication:
          "Undergraduate Student (BA (Hons.) with Research in Psychology), Department of Psychology, Galgotias University, Greater Noida, Uttar Pradesh, India",
      },
    ],
  },
  {
    serial: 4,
    slug: "emotional-intelligence-empathy-coping-spirituality",
    title:
      "Emotional Intelligence, Empathy, and Coping Strategies Among Spiritual and Non-Spiritual Individuals: A Comparative Study",
    type: "RESEARCH_ARTICLE",
    pageStart: 33,
    pageEnd: 40,
    submittedDate: "2026-06-18T00:00:00Z",
    acceptedDate: "2026-10-21T00:00:00Z",
    publishedDate: "2026-12-01T12:07:00Z",
    pdfFile: "04-emotional-intelligence-empathy-coping-spirituality.pdf",
    keywords: [
      "emotional intelligence",
      "empathy",
      "coping strategies",
      "spirituality",
      "comparative study",
    ],
    abstract:
      "This study compared spiritual and non-spiritual individuals on emotional intelligence, empathy, and coping strategies, and examined how these variables are related. A total of 300 participants (150 spiritual, 150 non-spiritual) completed a 33-item self-report emotional intelligence questionnaire, the Toronto Empathy Questionnaire, and the Brief COPE. Groups were compared using independent-samples t tests, and associations were examined using Pearson correlations in the pooled sample. The spiritual group scored higher on emotional intelligence (M = 116.79 vs. 86.73, d = 1.05) and empathy (M = 49.50 vs. 40.46, d = 0.92). They also scored higher on active coping, instrumental support, positive reframing, planning, humour, religious coping, and acceptance, whereas the non-spiritual group scored higher on denial, substance use, venting, self-blame, and self-distraction. Emotional support did not differ between groups. In the pooled sample, emotional intelligence and empathy were positively correlated with engagement-oriented coping and negatively correlated with denial, substance use, and venting. Because the design is cross-sectional and all measures were self-reported, the findings describe group differences and associations and do not show that spirituality causes them. Group-specific correlations and the role of possible confounding variables should be examined in future research.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The author declares no conflicts of interest.",
    ethicsApproval:
      "Formal ethics approval for this study was obtained from the author's department.",
    dataAvailability:
      "The data supporting the findings of this study are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "bhuvneshSharma",
        isCorresponding: true,
        affiliationAtPublication:
          "Postgraduate Student, Department of Psychology, Chandigarh University, Mohali, Punjab, India",
      },
    ],
  },
  {
    serial: 5,
    slug: "relapsing-schizophrenia-medication-non-adherence-case-report",
    title:
      "Relapsing Schizophrenia with Medication Non-Adherence in a 50-Year-Old Woman: A Psychodiagnostic Case Report",
    type: "CASE_STUDY",
    pageStart: 41,
    pageEnd: 49,
    submittedDate: "2026-08-18T00:00:00Z",
    acceptedDate: "2026-11-02T00:00:00Z",
    publishedDate: "2026-12-01T12:06:00Z",
    pdfFile:
      "05-relapsing-schizophrenia-medication-non-adherence-case-report.pdf",
    keywords: [
      "schizophrenia",
      "relapse",
      "medication non-adherence",
      "auditory hallucinations",
      "catatonia",
      "psychodiagnostic assessment",
      "case report",
    ],
    abstract:
      "Background: Schizophrenia is a chronic, relapsing psychotic disorder in which medication non-adherence is a major driver of relapse. Careful psychodiagnostic assessment helps distinguish it from other disorders with psychotic, cognitive, or catatonic features. Case presentation: A 50-year-old married woman with seven years of schooling was brought by her husband to a government mental hospital for her fourth psychotic episode. Her complaints were disorganized thinking, auditory and visual hallucinations, disturbed sleep, poor hygiene, and memory loss. Case notes show earlier episodes in 2003, 2011, and 2014, and her medication had been stopped without clinical advice. Mental status examination showed poor self-care, psychomotor retardation with occasional waxy flexibility, flat and incongruent affect, loosening of associations, thought blocking, persecutory delusions, third person commenting auditory hallucinations, impaired attention and recent memory, and absent insight (Grade I). No significant physical findings were noted. No standardized rating scales, laboratory tests, or neuroimaging were available. Diagnosis and outcome: A provisional diagnosis of schizophrenia was made. Details of the medications prescribed, treatment response, and follow-up outcome were not available at the time of writing, so conclusions are limited to the assessment phase. Conclusion: The case shows a long relapsing course, marked functional decline, and the role of medication discontinuation. It highlights the value of structured assessment, early recognition of relapse signs, and family-involved adherence support in community mental health practice.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The author declares no conflicts of interest.",
    ethicsApproval:
      "Written informed consent for the publication of this case report and any accompanying clinical information, including anonymized assessment findings, was obtained from the patient and her husband, who acted as her informant and caregiver. This single case report was prepared in accordance with the CARE reporting guidelines and adheres to the ethical principles of the Declaration of Helsinki.",
    dataAvailability:
      "This is a single anonymized case report, and no datasets were generated or analyzed beyond the clinical information reported here. Further information is available from the corresponding author upon reasonable request, subject to protecting the patient's confidentiality; identifiable data cannot be shared.",
    acknowledgments:
      "The author thanks the supervising faculty and the clinical team.",
    authors: [
      {
        key: "shimiyaNesrin",
        isCorresponding: true,
        affiliationAtPublication:
          "Postgraduate Student (MA Applied Clinical Psychology), Lovely Professional University, Punjab, India",
      },
    ],
  },
  {
    serial: 6,
    slug: "instruments-measuring-dependence-conversational-ai-cosmin",
    title:
      "Instruments for Measuring Dependence on Conversational Artificial Intelligence: A PRISMA-Guided Systematic Review of Open-Access Evidence Mapped to COSMIN Measurement Properties",
    type: "REVIEW_ARTICLE",
    pageStart: 50,
    pageEnd: 63,
    submittedDate: "2026-07-29T00:00:00Z",
    acceptedDate: "2026-10-20T00:00:00Z",
    publishedDate: "2026-12-01T12:05:00Z",
    pdfFile:
      "06-instruments-measuring-dependence-conversational-ai-cosmin.pdf",
    keywords: [
      "conversational artificial intelligence",
      "chatbot dependence",
      "problematic use",
      "psychometrics",
      "COSMIN",
      "systematic review",
    ],
    abstract:
      "Concern about emotional and behavioral dependence on conversational artificial intelligence (AI) is growing; in a 2026 national survey, 36% of US psychologists reported patients developing a level of dependency on a chatbot. Many self-report scales have appeared since 2024, but their measurement properties have not been systematically mapped. This PRISMA 2020–guided review of open-access evidence identified instruments measuring dependence, problematic use, or addiction-like use of conversational AI and coded the measurement properties reported for each using the COSMIN taxonomy. Structured web searches completed on 6–7 October 2025 identified 12 instrument studies: eight original instruments and four cross-cultural adaptations. Coding was done at abstract level by the reviewer, and no risk-of-bias ratings were made. Ten studies reported structural validity, ten reported internal consistency, ten reported hypothesis testing, three reported measurement invariance, and two reported test–retest reliability. No study reported measurement error, responsiveness, or validation against a clinical criterion. These counts are lower bounds, because verification searches on 17 October 2025 identified at least 12 further eligible records, some with test–retest or invariance evidence. Most samples were students or online convenience samples, and several instruments were adapted from behavioral-addiction measures. No instrument can currently be recommended for clinical screening.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Not applicable. This review synthesized publicly available published and preprint sources and did not involve human participants or identifiable personal data.",
    dataAvailability:
      "The search log and extraction tables supporting this review are provided in Appendix A. Further materials are available from the corresponding author on reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "vishalAnand",
        isCorresponding: true,
        affiliationAtPublication:
          "PhD Scholar, Amity Institute of Behavioural and Allied Sciences (AIBAS), Amity University Gurugram, Haryana, India",
      },
      {
        key: "ajitKumar",
        isCorresponding: false,
        affiliationAtPublication:
          "PhD Research Scholar, Department of Psychology, Tilka Manjhi Bhagalpur University, Bhagalpur, Bihar, India",
      },
    ],
  },
  {
    serial: 7,
    slug: "loneliness-psychological-cognitive-health-post-pandemic",
    title:
      "Understanding the Impact of Loneliness on Psychological and Cognitive Health in the Post-Pandemic Era: A Systematic Review",
    type: "REVIEW_ARTICLE",
    pageStart: 64,
    pageEnd: 75,
    submittedDate: "2026-06-18T00:00:00Z",
    acceptedDate: "2026-10-16T00:00:00Z",
    publishedDate: "2026-12-01T12:04:00Z",
    pdfFile: "07-loneliness-psychological-cognitive-health-post-pandemic.pdf",
    keywords: [
      "loneliness",
      "social isolation",
      "COVID-19",
      "long COVID",
      "depression",
      "anxiety",
      "post-traumatic stress",
      "cognition",
      "PRISMA-guided review",
    ],
    abstract:
      "Loneliness increased modestly during the COVID-19 pandemic and is a recognized risk factor for depression, anxiety, and cognitive decline, while long COVID may add a further route to social disconnection. Whether loneliness links long COVID to later mental health and cognitive outcomes is unestablished. This review followed the Preferred Reporting Items for Systematic Reviews and Meta-Analyses (PRISMA) 2020 guideline and was restricted to openly accessible sources found by general web search. Eligible studies were prospective, had at least two measurement waves, measured loneliness or social isolation, and reported a mental health or cognitive outcome (or loneliness or isolation as the outcome) in a pandemic or post-COVID-19 context. Six primary longitudinal studies and three syntheses were included; two drew on the same Korean panel survey. Loneliness predicted later depressive symptoms, anxiety symptoms, and post-traumatic stress, in part through perceived stress, whereas depression and anxiety were associated with later isolation and loneliness in the Korean panel. A meta-analysis of longitudinal studies reported a small pandemic-related increase in loneliness, and a systematic review linked loneliness to subjective, but not consistently objective, cognitive decline in older adults. None of the retrieved studies tested loneliness as a mediator between long COVID and later outcomes. Because the search was limited to open-access sources and screening was done by the reviewer, findings are preliminary and directional. Future research should use multi-database searches, three or more waves, pre-infection baselines, and mediation designs in long COVID cohorts.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Ethics approval and informed consent were not required, as this study is a review and did not involve human participants or animals.",
    dataAvailability:
      "The search queries, the lists of included and excluded records, and the extracted data supporting this review are provided in the Methods and Procedures section and Appendix A (Tables A1–A3). Additional data are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "garimaRanga",
        isCorresponding: true,
        affiliationAtPublication:
          "Lecturer and Clinical Psychologist, Department of Clinical Psychology, Institute of Human Behaviour and Allied Sciences (IHBAS), Delhi, India",
      },
      {
        key: "ridaFatima",
        isCorresponding: false,
        affiliationAtPublication:
          "PhD Scholar, Amity Institute of Behavioural and Allied Sciences (AIBAS), Amity University Gurugram, Haryana, India",
      },
    ],
  },
  {
    serial: 8,
    slug: "attachment-style-self-esteem-academic-performance",
    title:
      "Attachment Style and Its Impact on Self-Esteem and Academic Performance Among University Students",
    type: "RESEARCH_ARTICLE",
    pageStart: 76,
    pageEnd: 83,
    submittedDate: "2026-07-13T00:00:00Z",
    acceptedDate: "2026-10-19T00:00:00Z",
    publishedDate: "2026-12-01T12:03:00Z",
    pdfFile: "08-attachment-style-self-esteem-academic-performance.pdf",
    keywords: [
      "attachment style",
      "secure attachment",
      "self-esteem",
      "academic performance",
      "university students",
      "adult attachment theory",
    ],
    abstract:
      "This study examined how adult attachment style (secure, anxious, avoidant) relates to self-esteem and self-reported academic performance among undergraduate students (N = 60; 28 men and 32 women, aged 18–23 years, M = 19.2). Participants completed an online survey with a modified Adult Attachment Scale, the Rosenberg Self-Esteem Scale, and an 8-item self-constructed Academic Performance Scale. Most participants had a dominant secure attachment style (58.33%), followed by anxious (23.33%) and avoidant (18.33%) styles. Secure attachment was positively correlated with self-esteem (r = .54) and academic performance (r = .48), whereas anxious (r = −.46 and −.39) and avoidant (r = −.38 and −.34) attachment were negatively correlated with both. Academic performance differed across dominant attachment styles (secure M = 22.86, anxious M = 20.14, avoidant M = 19.73), F(2, 57) = 9.53, p < .001, and the secure group's mean self-esteem (28.14) was higher than the anxious group's (24.57). Calculated from the correlation matrix, self-esteem statistically accounted for most of the association between secure attachment and academic performance. No significant gender differences were found for self-esteem or academic performance. Because the study is cross-sectional, relies on self-report and a small convenience sample, and uses a self-constructed performance measure, the findings show associations and do not establish that attachment style causes these outcomes.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Formal ethics approval for this study was obtained from the authors' department. Participants gave digitally signed informed consent before taking part.",
    dataAvailability:
      "The data supporting the findings of this study are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "alkaPandey",
        isCorresponding: true,
        correspondingEmail: "alka.pandey@galgotiasuniversity.edu.in",
        affiliationAtPublication:
          "Associate Professor, School of Liberal Education, Galgotias University, Greater Noida, Uttar Pradesh, India",
      },
      {
        key: "parulSharma",
        isCorresponding: false,
        affiliationAtPublication:
          "Undergraduate Research Scholar, School of Liberal Education, Galgotias University, Greater Noida, Uttar Pradesh, India",
      },
    ],
  },
  {
    serial: 9,
    slug: "sleep-disturbance-problem-solving-confidence-college-students",
    title:
      "Association Between Sleep Disturbance and Problem-Solving Confidence in College-Going Students: An Empirical Correlational Study",
    type: "RESEARCH_ARTICLE",
    pageStart: 84,
    pageEnd: 92,
    submittedDate: "2026-08-13T00:00:00Z",
    acceptedDate: "2026-11-03T00:00:00Z",
    publishedDate: "2026-12-01T12:02:00Z",
    pdfFile:
      "09-sleep-disturbance-problem-solving-confidence-college-students.pdf",
    keywords: [
      "sleep quality",
      "problem-solving confidence",
      "sleep hygiene",
      "stress",
      "screen time",
      "physical activity",
    ],
    abstract:
      "Sleep disturbance is widespread among students and is known to affect cognitive functioning, but its relation to problem-solving confidence, a person's belief in their ability to solve problems, has received little attention. This correlational study examined the association between sleep disturbance and problem-solving confidence among 49 college students recruited by purposive sampling through a survey. Sleep was assessed with the Pittsburgh Sleep Quality Index, and problem-solving confidence with the Problem-Solving Confidence Scale developed by Tolga Gök. A Pearson partial correlation, controlling for age, gender, and residential area, showed a strong association between sleep disturbance and problem-solving confidence (r = .861). Only 8 of the 49 students reported good sleep hygiene with no sleep disturbance and high problem-solving confidence. Item-level observations suggested that stress, excessive screen time, and low physical activity were related to poorer sleep, and that students with sleep disturbance described being afraid of mistakes, easily discouraged, and less engaged when solving problems. The article also reviews the neural mechanisms of sleep and problem solving and outlines sleep hygiene practices. The sample was small and purposive, the measures were self-reported, and the associations of stress, screen time, and physical activity were not tested statistically, so the findings are preliminary and do not show that sleep disturbance causes lower confidence.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The author declares no conflicts of interest.",
    ethicsApproval:
      "Formal ethics approval for this study was obtained from the author's department.",
    dataAvailability:
      "The data supporting the findings of this study are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "karunaChaudhary",
        isCorresponding: true,
        affiliationAtPublication:
          "Psychology Student, Guru Jambheshwar University of Science and Technology, Hisar, Haryana, India",
      },
    ],
  },
  {
    serial: 10,
    slug: "correspondence-large-language-model-outputs-human-responses",
    title:
      "Understanding the Correspondence Between Large Language Model Outputs and Human Responses: A Systematic Review",
    type: "REVIEW_ARTICLE",
    pageStart: 93,
    pageEnd: 120,
    submittedDate: "2026-07-16T00:00:00Z",
    acceptedDate: "2026-10-31T00:00:00Z",
    publishedDate: "2026-12-01T12:01:00Z",
    pdfFile:
      "10-correspondence-large-language-model-outputs-human-responses.pdf",
    keywords: [
      "large language models",
      "synthetic participants",
      "silicon samples",
      "construct validity",
      "algorithmic fidelity",
      "survey simulation",
      "psychometrics",
      "systematic review",
    ],
    abstract:
      "Large language models (LLMs) are proposed as low-cost stand-ins for human participants, but evidence on when their output corresponds to human data is dispersed and seldom organized by the level at which correspondence is claimed. This review aimed to synthesize empirical evaluations of LLMs as surrogate respondents in psychological and survey research by the level of correspondence tested (aggregate pattern, magnitude and distribution, individual-level and structural properties) and by robustness. The PRISMA 2020-, PRISMA-S-, and SWiM-guided systematic review with narrative synthesis used open-web searches (6–7 March 2026), source verification (17 March), and citation chasing (4 July 2026). Of 35 records identified, 26 empirical evaluations (2023–2026; 14 peer-reviewed, 12 preprints) were included. Authors concluded high correspondence in 3 studies, mixed in 10, and low in 13. Aggregate pattern was recovered fully or partly in all 17 studies that tested it, whereas failure was reported for magnitude or distribution in 12 of 22 studies, for individual-level or structural properties in 12 of 17, and for robustness in 9 of 15. Only 4 studies used an independent or post-cutoff benchmark, 4 prespecified protocol, and 2 open codes. Larger or newer models did not reliably improve fidelity. Validity is level- and use-specific, and aggregate plausibility is not evidence that LLMs can replace human participants for inference about populations, subgroups, or individuals. Because the search was not multi-database, and screening was single-reviewer, counts describe the retrieved evidence only; registered protocols, dual-reviewer screening, and standardized reporting are needed.",
    fundingInfo: "This research received no external funding.",
    conflictOfInterest: "The authors declare no conflicts of interest.",
    ethicsApproval:
      "Ethics approval and informed consent were not required, as this study is a review and did not involve human participants or animals.",
    dataAvailability:
      "The search logs, extraction tables, and figure source files supporting this review are provided in Appendices A–E. Additional data are available from the corresponding author upon reasonable request.",
    acknowledgments: null,
    authors: [
      {
        key: "garimaRanga",
        isCorresponding: true,
        affiliationAtPublication:
          "Lecturer and Clinical Psychologist, Department of Clinical Psychology, Institute of Human Behaviour and Allied Sciences (IHBAS), Delhi, India",
      },
      {
        key: "vishalAnand",
        isCorresponding: false,
        affiliationAtPublication:
          "PhD Scholar, Amity Institute of Behavioural and Allied Sciences (AIBAS), Amity University Gurugram, Haryana, India",
      },
    ],
  },
];

async function upsertAffiliation(data) {
  const existing = await prisma.affiliation.findFirst({
    where: {
      institution: data.institution,
      department: data.department ?? null,
      city: data.city,
      country: data.country,
    },
  });
  if (existing) return existing;
  return prisma.affiliation.create({
    data: {
      institution: data.institution,
      department: data.department ?? null,
      city: data.city,
      state: data.state ?? null,
      country: data.country,
    },
  });
}

async function upsertAuthors() {
  const authorIds = {};
  for (const [key, spec] of Object.entries(AUTHORS)) {
    const emailCandidates = [spec.email, ...(spec.legacyEmails ?? [])];
    const orConditions = emailCandidates.map((email) => ({ email }));
    if (spec.orcid) orConditions.unshift({ orcid: spec.orcid });

    const existing = await prisma.author.findFirst({
      where: { OR: orConditions },
    });

    const author = existing
      ? await prisma.author.update({
          where: { id: existing.id },
          data: {
            firstName: spec.firstName,
            lastName: spec.lastName,
            ...(spec.title ? { title: spec.title } : {}),
            email: spec.email,
            ...(spec.orcid ? { orcid: spec.orcid } : {}),
          },
        })
      : await prisma.author.create({
          data: {
            firstName: spec.firstName,
            lastName: spec.lastName,
            title: spec.title ?? null,
            email: spec.email,
            orcid: spec.orcid ?? null,
          },
        });

    const affiliation = await upsertAffiliation(spec.affiliation);
    await prisma.authorAffiliation.upsert({
      where: {
        authorId_affiliationId: {
          authorId: author.id,
          affiliationId: affiliation.id,
        },
      },
      update: {
        isPrimary: true,
        position: spec.affiliation.position ?? null,
        current: true,
      },
      create: {
        authorId: author.id,
        affiliationId: affiliation.id,
        isPrimary: true,
        position: spec.affiliation.position ?? null,
        current: true,
      },
    });

    authorIds[key] = author.id;
  }
  return authorIds;
}

async function syncJournalAndBoard(journalId) {
  await prisma.journal.update({
    where: { id: journalId },
    data: {
      subjectArea: "Psychology",
      publisherAddress: "A/107, Sardar Patel Nagar, Mahuli",
      publisherCity: "Patna",
      publisherState: "Bihar",
      publisherCountry: "India",
      publisherZip: "804453",
      registeredOfficeLabel: "Registered Office",
      corporateOfficeLabel: "Corporate Office",
      corporateOfficeAddress:
        "D - Mohan Garden, Dwarka Mor, Uttam Nagar, New Delhi, 110059, India",
    },
  });

  await prisma.editorialBoardMember.updateMany({
    where: { id: "board-ashwarya-raj-laxmi" },
    data: { isActive: false },
  });

  await prisma.editorialBoardMember.updateMany({
    where: { id: "board-priyanka-verma" },
    data: { email: "pverma1@ggn.amity.edu" },
  });

  await prisma.editorialBoardMember.updateMany({
    where: { id: "board-luxita-sharma" },
    data: {
      title: "Prof. (Dr.)",
      designation:
        "Professor & Officiating Director, Amity Medical School; Head, Department of Dietetics and Applied Nutrition",
      biography:
        "Prof. (Dr.) Luxita Sharma is a Professor & Officiating Director of Amity Medical School and Head of the Department of Dietetics and Applied Nutrition at Amity University Haryana. She is one of India's most prolific scholars in nutritional sciences with over two decades of experience. She has authored 18 books published by Wiley, CRC Press, and Springer, contributed over 118 research papers, and holds 10 patents. Her h-index of 9 reflects the sustained reach of her scholarly contributions.",
    },
  });

  const boardOrder = [
    "board-priyanka-verma",
    "board-vikas-sharma",
    "board-tanu-kukreja",
    "board-pragyendu",
    "board-ravinder-kumar",
    "board-alka-pandey",
    "board-akshay-ohlan",
    "board-pcs-devara",
    "board-anu-gauba",
    "board-luxita-sharma",
    "board-pooja-rana",
    "board-sanjay-jha",
    "board-pallavi-beri",
    "board-neha-mishra",
  ];
  for (let i = 0; i < boardOrder.length; i++) {
    await prisma.editorialBoardMember.updateMany({
      where: { id: boardOrder[i] },
      data: { displayOrder: i + 1 },
    });
  }
}

async function ensureIssue() {
  let journal = await prisma.journal.findFirst();
  if (!journal) {
    journal = await prisma.journal.create({
      data: {
        id: "journal-singleton",
        name: "Etthos Journal of Health, Behavior and Applied Psychology",
        shortName: "EJHBAP",
        publisher:
          "Etthos Institute of Behavioral Research and Training Pvt. Ltd.",
        publisherAddress: "A/107, Sardar Patel Nagar, Mahuli",
        publisherCity: "Patna",
        publisherState: "Bihar",
        publisherCountry: "India",
        publisherZip: "804453",
        registeredOfficeLabel: "Registered Office",
        corporateOfficeLabel: "Corporate Office",
        corporateOfficeAddress:
          "D - Mohan Garden, Dwarka Mor, Uttam Nagar, New Delhi, 110059, India",
        subjectArea: "Psychology",
        contactEmail: "support@etthos.com",
        infoEmail: "info@etthos.com",
        contactPhone: "+91 72610 28965",
        websiteUrl: "https://etthosjournal.com",
        mainWebsiteUrl: "https://etthos.com",
        establishedYear: 2026,
      },
    });
  } else {
    await syncJournalAndBoard(journal.id);
  }

  const volume = await prisma.volume.upsert({
    where: {
      journalId_number: {
        journalId: journal.id,
        number: 1,
      },
    },
    update: {
      year: 2026,
      description: "Volume 1 (2026)",
    },
    create: {
      journalId: journal.id,
      number: 1,
      year: 2026,
      description: "Volume 1 (2026)",
    },
  });

  const issue = await prisma.issue.upsert({
    where: {
      volumeId_number: {
        volumeId: volume.id,
        number: 1,
      },
    },
    update: {
      title: "Inaugural Issue",
      description:
        "Volume 1, Issue 1 — December 2026 | Etthos Journal of Health, Behavior and Applied Psychology",
      published: true,
      publishedDate: new Date("2026-12-01T12:00:00Z"),
    },
    create: {
      volumeId: volume.id,
      number: 1,
      title: "Inaugural Issue",
      description:
        "Volume 1, Issue 1 — December 2026 | Etthos Journal of Health, Behavior and Applied Psychology",
      published: true,
      publishedDate: new Date("2026-12-01T12:00:00Z"),
    },
  });

  return issue;
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run");
  const seenSlugs = new Set();
  for (const item of ARTICLES) {
    if (seenSlugs.has(item.slug)) {
      throw new Error(`Duplicate article slug: ${item.slug}`);
    }
    seenSlugs.add(item.slug);
    const filePath = path.join(PDF_PUBLIC_DIR, item.pdfFile);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing PDF asset: ${filePath}`);
    }
    for (const a of item.authors) {
      if (!AUTHORS[a.key]) {
        throw new Error(`Unknown author key "${a.key}" on article ${item.serial}`);
      }
    }
  }

  if (isDryRun) {
    console.log(
      `[dry-run] Validated ${Object.keys(AUTHORS).length} authors and ${ARTICLES.length} entries:`,
    );
    for (const item of ARTICLES) {
      const pdfSize = fs.statSync(path.join(PDF_PUBLIC_DIR, item.pdfFile)).size;
      console.log(
        `  [${String(item.serial).padStart(2, "0")}] p.${item.pageStart}${item.pageEnd ? `-${item.pageEnd}` : "+"} | ${item.type} | ${item.title} (${pdfSize} bytes)`,
      );
    }
    return;
  }

  const issue = await ensureIssue();
  const authorIds = await upsertAuthors();

  const removedFullVolume = await prisma.article.deleteMany({
    where: {
      slug: "ejhbap-volume-1-issue-1-december-2026-complete-volume",
    },
  });
  if (removedFullVolume.count > 0) {
    console.log(
      `Removed ${removedFullVolume.count} complete-volume article entry from issue.`,
    );
  }

  console.log(
    `Publishing ${ARTICLES.length} entries into Vol. 1, Issue 1 (issueId=${issue.id})...`,
  );

  for (const item of ARTICLES) {
    const filePath = path.join(PDF_PUBLIC_DIR, item.pdfFile);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing PDF asset: ${filePath}`);
    }
    const pdfSize = fs.statSync(filePath).size;
    const pdfUrl = `/publications/vol-1-issue-1/${item.pdfFile}`;

    const article = await prisma.article.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        abstract: item.abstract,
        type: item.type,
        published: true,
        publishedDate: new Date(item.publishedDate),
        submittedDate: item.submittedDate ? new Date(item.submittedDate) : null,
        acceptedDate: item.acceptedDate ? new Date(item.acceptedDate) : null,
        pageStart: item.pageStart,
        pageEnd: item.pageEnd,
        pdfUrl,
        pdfSize,
        fundingInfo: item.fundingInfo,
        conflictOfInterest: item.conflictOfInterest,
        ethicsApproval: item.ethicsApproval,
        dataAvailability: item.dataAvailability,
        acknowledgments: item.acknowledgments,
        issueId: issue.id,
      },
      create: {
        slug: item.slug,
        title: item.title,
        abstract: item.abstract,
        type: item.type,
        published: true,
        publishedDate: new Date(item.publishedDate),
        submittedDate: item.submittedDate ? new Date(item.submittedDate) : null,
        acceptedDate: item.acceptedDate ? new Date(item.acceptedDate) : null,
        pageStart: item.pageStart,
        pageEnd: item.pageEnd,
        pdfUrl,
        pdfSize,
        fundingInfo: item.fundingInfo,
        conflictOfInterest: item.conflictOfInterest,
        ethicsApproval: item.ethicsApproval,
        dataAvailability: item.dataAvailability,
        acknowledgments: item.acknowledgments,
        issueId: issue.id,
      },
    });

    await prisma.articleAuthor.deleteMany({
      where: { articleId: article.id },
    });
    for (let idx = 0; idx < item.authors.length; idx++) {
      const a = item.authors[idx];
      await prisma.articleAuthor.create({
        data: {
          articleId: article.id,
          authorId: authorIds[a.key],
          order: idx + 1,
          isCorresponding: a.isCorresponding,
          correspondingEmail: a.correspondingEmail ?? null,
          affiliationAtPublication: a.affiliationAtPublication,
        },
      });
    }

    await prisma.articleKeyword.deleteMany({
      where: { articleId: article.id },
    });
    for (const kwName of item.keywords) {
      const kw = await prisma.keyword.upsert({
        where: { name: kwName },
        update: {},
        create: { name: kwName },
      });
      await prisma.articleKeyword.create({
        data: {
          articleId: article.id,
          keywordId: kw.id,
        },
      });
    }

    console.log(
      `  [${String(item.serial).padStart(2, "0")}] ${item.title} (${pdfSize} bytes)`,
    );
  }

  console.log("Done. All 10 articles published serially and journal/board metadata synced.");
}

main()
  .catch((err) => {
    console.error("Failed to publish Volume 1, Issue 1:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
