export interface SurveyEvidenceItem {
  id:
    | "paymentFriction"
    | "cancelledSmallOrders"
    | "wantAutoSplit"
    | "wantPooledFees"
    | "groupOften"
    | "hostChases"
    | "waitFirst"
    | "pgFlat";
  count: number;
  total: number;
  finding: string;
}

export const SURVEY_SAMPLE_SIZE = 21 as const;

export const SURVEY_EVIDENCE: Record<SurveyEvidenceItem["id"], SurveyEvidenceItem> = {
  paymentFriction: {
    id: "paymentFriction",
    count: 17,
    total: SURVEY_SAMPLE_SIZE,
    finding: "faced delays, awkwardness or forgotten payments splitting bills",
  },
  cancelledSmallOrders: {
    id: "cancelledSmallOrders",
    count: 16,
    total: SURVEY_SAMPLE_SIZE,
    finding: "cancelled an order under ₹120 because of fees",
  },
  wantAutoSplit: {
    id: "wantAutoSplit",
    count: 19,
    total: SURVEY_SAMPLE_SIZE,
    finding: "rated auto-split 4-5 out of 5",
  },
  wantPooledFees: {
    id: "wantPooledFees",
    count: 16,
    total: SURVEY_SAMPLE_SIZE,
    finding: "rated pooled ₹0 delivery 4-5 out of 5",
  },
  groupOften: {
    id: "groupOften",
    count: 15,
    total: SURVEY_SAMPLE_SIZE,
    finding: "order in a group at least half the time",
  },
  hostChases: {
    id: "hostChases",
    count: 10,
    total: SURVEY_SAMPLE_SIZE,
    finding: "one person pays and chases on UPI",
  },
  waitFirst: {
    id: "waitFirst",
    count: 8,
    total: SURVEY_SAMPLE_SIZE,
    finding: "wait for everyone to pay before ordering",
  },
  pgFlat: {
    id: "pgFlat",
    count: 10,
    total: SURVEY_SAMPLE_SIZE,
    finding: "live in PG or flat; 6 hostel, 5 day scholars",
  },
} as const;
