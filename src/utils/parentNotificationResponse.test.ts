import assert from "node:assert/strict";
import test from "node:test";
import {
  filterCompletedGroupedPublicationNotifications,
  getCompletedGroupedPublicationIds,
} from "./groupedEvaluationVisibility.js";
import {
  mapParentNotificationResponse,
  type ParentNotificationResponseRow,
} from "./parentNotificationResponse.js";

const makeRow = (
  overrides: Partial<ParentNotificationResponseRow> = {},
): ParentNotificationResponseRow => ({
  id: 1,
  title: "Information",
  body: "Message",
  type: "grade",
  is_read: false,
  created_at: "2026-07-14T10:00:00.000Z",
  publicationId: null,
  evaluationId: null,
  dedupeKey: null,
  invalidationDomain: null,
  invalidationChildId: null,
  ...overrides,
});

const apiJson = (rows: ParentNotificationResponseRow[]) => JSON.parse(JSON.stringify(
  rows.map((row) => mapParentNotificationResponse(row, "parent-1")),
)) as Array<Record<string, unknown>>;

const assertApiType = (row: ParentNotificationResponseRow, expectedType: string) => {
  assert.equal(apiJson([row])[0].type, expectedType);
};

test("grouped monthly evaluation announcements serialize as homework", () => {
  assertApiType(makeRow({
    publicationId: 31,
    title: "Nouveau programme d’évaluations mensuelles",
  }), "homework");
});

test("individual monthly evaluation announcements serialize as homework", () => {
  assertApiType(makeRow({
    evaluationId: 41,
    title: "Évaluation prévue",
  }), "homework");
});

test("monthly evaluation grades stay in Notes", () => {
  assertApiType(makeRow({
    title: "Nouvelle note d’évaluation mensuelle",
    dedupeKey: "grade-51-event-0",
  }), "grade");
});

test("grouped homework announcements serialize as homework", () => {
  assertApiType(makeRow({
    publicationId: 61,
    title: "Nouveau programme de devoirs",
  }), "homework");
});

test("grouped composition announcements serialize as homework", () => {
  assertApiType(makeRow({
    publicationId: 71,
    title: "Programme d’examens",
  }), "homework");
});

test("homework grades stay in Notes", () => {
  assertApiType(makeRow({
    title: "Nouvelle note de devoir",
    dedupeKey: "grade-81-event-0",
  }), "grade");
});

test("composition grades stay in Notes", () => {
  assertApiType(makeRow({
    title: "Nouvelle note de composition",
    dedupeKey: "grade-91-event-0",
  }), "grade");
});

test("interrogation announcements serialize as homework", () => {
  assertApiType(makeRow({
    evaluationId: 101,
    title: "Évaluation prévue",
  }), "homework");
});

test("interrogation grades stay in Notes", () => {
  assertApiType(makeRow({
    title: "Évaluation prévue",
    dedupeKey: "grade-111-event-0",
  }), "grade");
});

test("absence notifications retain their existing category", () => {
  assertApiType(makeRow({ type: "absence", title: "Absence" }), "absence");
});

test("late-arrival notifications retain their existing category", () => {
  assertApiType(makeRow({ type: "absence", title: "Retard enregistré" }), "absence");
});

test("tuition notifications remain informational", () => {
  assertApiType(makeRow({ type: "info", title: "Frais de scolarité" }), "info");
});

test("general notifications remain informational", () => {
  assertApiType(makeRow({ type: "info", title: "Message de l’établissement" }), "info");
});

test("different titles do not change the category of a structured announcement", () => {
  const first = apiJson([makeRow({ publicationId: 121, title: "Titre mensuel A" })])[0];
  const second = apiJson([makeRow({ publicationId: 122, title: "Titre mensuel B" })])[0];

  assert.equal(first.type, "homework");
  assert.equal(second.type, "homework");
});

test("similar announcement and grade titles remain distinct by structured metadata", () => {
  const announcement = makeRow({
    id: 131,
    evaluationId: 131,
    title: "Nouvelle évaluation mensuelle",
  });
  const grade = makeRow({
    id: 132,
    title: "Nouvelle évaluation mensuelle",
    dedupeKey: "grade-132-event-0",
  });

  assert.deepEqual(apiJson([announcement, grade]).map(({ type }) => type), ["homework", "grade"]);
});

test("completed grouped publications are absent from the homework API payload", () => {
  const rows = [
    makeRow({ id: 141, publicationId: 141 }),
    makeRow({ id: 142, publicationId: 142 }),
  ];
  const completedIds = getCompletedGroupedPublicationIds([
    { publicationId: 141, expectedStudentCount: 2, recordedGradeCount: 2 },
    { publicationId: 142, expectedStudentCount: 2, recordedGradeCount: 1 },
  ]);
  const visibleRows = filterCompletedGroupedPublicationNotifications(rows, completedIds);

  assert.deepEqual(apiJson(visibleRows).map(({ id, type }) => ({ id, type })), [
    { id: "142", type: "homework" },
  ]);
});

test("historical monthly announcements use their publication ID without changing stored data", () => {
  const historicalRow = makeRow({
    publicationId: 151,
    title: "Évaluation mensuelle — ancien intitulé",
  });

  assert.equal(apiJson([historicalRow])[0].type, "homework");
  assert.equal(historicalRow.title, "Évaluation mensuelle — ancien intitulé");
});
