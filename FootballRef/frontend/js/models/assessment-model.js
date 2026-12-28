import { apiFetch } from "../api/api-client.js";
import { toLocalDateTime } from "./dates.js";

// Delegatova ocena i izvestaj o jednom sudiji. Koje delove obrazac ima, i koji od njih
// imaju situacije i stavke, salje server; ovde su samo natpisi.

const SECTIONS = {
  GENERAL: { label: "General" }, // uz beleske ima i ocene i tezinu utakmice
  MATCH_CONTROL: {
    label: "Match control",
    title:
      "Correct application and interpretation of the Laws of the Game, match control, tactical approach and " +
      "management of the match, with specific situations by minute",
  },
  DISCIPLINARY_CONTROL: {
    label: "Discipline",
    title:
      "Disciplinary measures, behaviour of players and club representatives (bench), with specific situations by minute",
  },
  PHYSICAL_CONDITION: { label: "Fitness", title: "Physical condition and positioning" },
  TEAMWORK: { label: "Teamwork", title: "Cooperation with the assistant referees and the fourth official" },
  PERSONALITY: { label: "Personality", title: "Personality of the referee" },
  FINAL_CONCLUSION: {
    label: "Conclusion",
    title: "Final conclusion and advice to improve the performance and personality of the referee",
  },
  POSITIVE_POINTS: { label: "Positive points", title: "Positive points" },
  POINTS_FOR_IMPROVEMENT: { label: "To improve", title: "Points for improvement" },
  PERFORMANCE: {
    label: "Performance",
    title: "Performance of the assistant referee: list the important decisions with the minute they were made",
  },
};

const CRITERIA = {
  CLOSE_TO_PLAY: "Always close to play, follows it at all times and does not get in the way",
  DIAGONAL_MOVEMENT: "Flexible diagonal system of movement",
  READY_TO_ACT: "Ready to act",
  ENTERS_PENALTY_AREA: "Enters the penalty area when necessary",
  RESTART_POSITIONING: "Effective positioning at restarts: free kicks, corner kicks and goal kicks",
  OFFSIDE_DECISIONS: 'Correct offside decisions and good use of the "wait and see" technique',
  ASSISTANT_POSITIONING: "Good positioning and movement",
  REFEREE_TEAMWORK: "Alert and in good cooperation with the referee",
  NEARBY_FOULS: "Timely reactions to fouls in their area",
  RESTART_CONTROL: "Effective control at restarts: free kicks, corner kicks and goal kicks",
};

export const DIFFICULTY_LABELS = { NORMAL: "Normal", DIFFICULT: "Difficult", VERY_DIFFICULT: "Very difficult" };

export const GENERAL = "GENERAL";

export const formatMark = (mark) => (mark === null ? "" : mark.toFixed(1));

function toSection({ section, notes, notesRequired, situations, ratings }) {
  return {
    section,
    ...SECTIONS[section],
    notes: notes ?? "",
    notesRequired, // bez njih izvestaj ne moze da se posalje
    situations, // null ako ih taj deo nema
    ratings: ratings && ratings.map((r) => ({ ...r, label: CRITERIA[r.criterion] })),
  };
}

export async function loadAssessment(matchId, userId) {
  const { mark, markWithoutError, difficulty, author, submittedAt, canEdit, sections } = await apiFetch(
    getPath(matchId, userId)
  );
  return {
    mark: formatMark(mark),
    markWithoutError: formatMark(markWithoutError),
    difficulty,
    author,
    submittedOn: submittedAt && toLocalDateTime(submittedAt).date,
    canEdit,
    sections: sections.map(toSection),
  };
}

// submit: false cuva nacrt, true salje izvestaj i posle toga nema izmena.
export async function saveAssessment(matchId, userId, { mark, markWithoutError, difficulty, sections }, submit) {
  const body = {
    mark: parseMark(mark),
    markWithoutError: parseMark(markWithoutError),
    difficulty,
    submit,
    sections: sections.map(({ section, notes, situations, ratings }) => ({
      section,
      notes,
      // potpuno prazan red je samo dodat, pa zaboravljen
      situations: situations
        ?.filter((s) => s.minute || s.description.trim())
        .map((s) => ({ minute: s.minute ? Number(s.minute) : null, description: s.description })),
      ratings: ratings?.map(({ criterion, rating }) => ({ criterion, rating })),
    })),
  };
  await apiFetch(getPath(matchId, userId), { method: "PUT", body });
}

// Sta jos fali za slanje i u kom tabu; null = sve je tu. Konacnu proveru radi server.
export function findMissing({ mark, difficulty, sections }) {
  if (!mark.trim()) return { target: GENERAL, message: "Enter the mark before you submit." };
  if (!difficulty) return { target: GENERAL, message: "Choose the difficulty of the match before you submit." };
  const unrated = sections.find((s) => s.ratings?.some((r) => !r.rating));
  if (unrated) return { target: unrated.section, message: "Choose +, 0 or − for every item before you submit." };
  const unwritten = sections.find((s) => s.notesRequired && !s.notes.trim());
  return unwritten
    ? { target: unwritten.section, message: `Write the notes in "${unwritten.label}" before you submit.` }
    : null;
}

const getPath = (matchId, userId) => `/matches/${matchId}/officials/${userId}/assessment`;

// "8,4" i "8.4" su isto.
function parseMark(text) {
  if (!text.trim()) return null;
  const mark = Number(text.replace(",", "."));
  if (!Number.isFinite(mark)) throw new Error("Enter the mark as a number, for example 8.4.");
  return mark;
}
