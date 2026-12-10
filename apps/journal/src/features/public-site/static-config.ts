import type { JournalInfo } from "./types";

export const JOURNAL_INFO_DEFAULTS: JournalInfo = {
  id: "frontend-default",
  name: "Etthos Journal of Health, Behavior and Applied Psychology",
  shortName: "EJHBAP",
  description:
    "Etthos Journal of Health, Behavior and Applied Psychology (EJHBAP) is a peer-reviewed, open-access academic journal published by Etthos Institute of Behavioral Research and Training Pvt Ltd, dedicated to advancing research in psychology and behavioural sciences.",
  issn: null,
  eissn: null,
  publisher: "Etthos Institute of Behavioral Research and Training Pvt. Ltd.",
  frequency: "Quarterly",
  language: "English",
  country: "India",
  websiteUrl: "https://etthosjournal.com",
  mainWebsiteUrl: "https://etthos.com",
  contactEmail: "support@etthos.com",
  infoEmail: "support@etthos.com",
  phone: null,
  subjectArea: "Psychology",
  subjectAreas: [
    "Clinical Psychology",
    "Positive Psychology",
    "Neuropsychology",
    "Developmental Psychology",
    "Counselling Psychology",
    "Forensic Psychology",
    "Educational Psychology",
    "Applied Psychology",
    "Health Psychology",
    "Cognitive Psychology",
    "Psychiatry",
    "Medicine",
    "Dietetics & Applied Nutrition",
    "Environment",
    "Journalism",
    "Law",
    "Liberal Arts",
    "Linguistics",
    "Nursing",

    "Media & Communication",
    "Ayurveda",
    "Yoga Science",
  ],
  accessPolicy: "Open Access",
  reviewModel: "Double-Blind Peer Review",
  license: "CC BY 4.0",
  establishedYear: null,
  registeredOffice: {
    label: "Registered Office",
    address: "A/107, Sardar Patel Nagar, Mahuli, Patna, Bihar, 804453, India",
  },
  corporateOffice: {
    label: "Corporate Office",
    address: "D - Mohan Garden, Dwarka Mor, Uttam Nagar, New Delhi, 110059, India",
  },
};

export const EDITORIAL_IMAGE_OVERRIDES: Record<string, string> = {
  "board-vikas-sharma": "/editorial-board/dr_vikas.jpeg",
};

export const EDITORIAL_BOARD_PRIORITY_ORDER: string[] = [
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

export const ISSUE_FULL_VOLUME_PDFS: Record<string, string> = {
  "volume-1-issue-1":
    "/publications/vol-1-issue-1/11-ejhbap-vol-1-issue-1-december-2026-complete-volume.pdf",
};

export const HERO_CONFIG = {
  titleLineOne: "Etthos Journal",
  titleLineTwo: "Health, Behavior and Applied Psychology",
};
