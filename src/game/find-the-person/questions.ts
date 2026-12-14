import { PersonCharacter } from "@/game/find-the-person/characters";

export type QuestionCategory =
  | "Facial Hair"
  | "Accessories"
  | "Hair"
  | "Face & Expression"
  | "Presentation";

export interface FindPersonQuestion {
  id: string;
  category: QuestionCategory;
  text: string;
  matches: (character: PersonCharacter) => boolean;
}

export const QUESTION_CATEGORIES: QuestionCategory[] = [
  "Facial Hair",
  "Accessories",
  "Hair",
  "Face & Expression",
  "Presentation",
];

export const FIND_THE_PERSON_QUESTIONS: FindPersonQuestion[] = [
  {
    id: "q-beard",
    category: "Facial Hair",
    text: "Does your character have a beard?",
    matches: (c) => c.attributes.beard,
  },
  {
    id: "q-mustache",
    category: "Facial Hair",
    text: "Does your character have a mustache?",
    matches: (c) => c.attributes.mustache,
  },
  {
    id: "q-glasses",
    category: "Accessories",
    text: "Is your character wearing glasses?",
    matches: (c) => c.attributes.glasses,
  },
  {
    id: "q-hat",
    category: "Accessories",
    text: "Does your character have a hat?",
    matches: (c) => c.attributes.hat,
  },
  {
    id: "q-earrings",
    category: "Accessories",
    text: "Is your character wearing earrings?",
    matches: (c) => c.attributes.earrings,
  },
  {
    id: "q-long-hair",
    category: "Hair",
    text: "Does your character have long hair?",
    matches: (c) => c.attributes.hairLength === "long",
  },
  {
    id: "q-short-hair",
    category: "Hair",
    text: "Does your character have short hair?",
    matches: (c) => c.attributes.hairLength === "short",
  },
  {
    id: "q-bald",
    category: "Hair",
    text: "Is your character bald?",
    matches: (c) => c.attributes.hairLength === "bald",
  },
  {
    id: "q-hair-black",
    category: "Hair",
    text: "Does your character have black hair?",
    matches: (c) =>
      c.attributes.hairLength !== "bald" && c.attributes.hairColor === "black",
  },
  {
    id: "q-hair-brown",
    category: "Hair",
    text: "Does your character have brown hair?",
    matches: (c) =>
      c.attributes.hairLength !== "bald" && c.attributes.hairColor === "brown",
  },
  {
    id: "q-hair-blonde",
    category: "Hair",
    text: "Does your character have blonde hair?",
    matches: (c) =>
      c.attributes.hairLength !== "bald" && c.attributes.hairColor === "blonde",
  },
  {
    id: "q-hair-red",
    category: "Hair",
    text: "Does your character have red hair?",
    matches: (c) =>
      c.attributes.hairLength !== "bald" && c.attributes.hairColor === "red",
  },
  {
    id: "q-hair-gray",
    category: "Hair",
    text: "Does your character have gray hair?",
    matches: (c) =>
      c.attributes.hairLength !== "bald" && c.attributes.hairColor === "gray",
  },
  {
    id: "q-eyes-blue",
    category: "Face & Expression",
    text: "Does your character have blue eyes?",
    matches: (c) => c.attributes.eyeColor === "blue",
  },
  {
    id: "q-eyes-brown",
    category: "Face & Expression",
    text: "Does your character have brown eyes?",
    matches: (c) => c.attributes.eyeColor === "brown",
  },
  {
    id: "q-eyes-green",
    category: "Face & Expression",
    text: "Does your character have green eyes?",
    matches: (c) => c.attributes.eyeColor === "green",
  },
  {
    id: "q-freckles",
    category: "Face & Expression",
    text: "Does your character have freckles?",
    matches: (c) => c.attributes.freckles,
  },
  {
    id: "q-rosy-cheeks",
    category: "Face & Expression",
    text: "Does your character have rosy cheeks?",
    matches: (c) => c.attributes.rosyCheeks,
  },
  {
    id: "q-smiling",
    category: "Face & Expression",
    text: "Is your character smiling?",
    matches: (c) => c.attributes.smiling,
  },
  {
    id: "q-feminine",
    category: "Presentation",
    text: "Does your character have a feminine look?",
    matches: (c) => c.attributes.gender === "feminine",
  },
  {
    id: "q-masculine",
    category: "Presentation",
    text: "Does your character have a masculine look?",
    matches: (c) => c.attributes.gender === "masculine",
  },
];

const QUESTION_BY_ID = new Map(
  FIND_THE_PERSON_QUESTIONS.map((q) => [q.id, q])
);

export function getQuestionById(id: string): FindPersonQuestion | undefined {
  return QUESTION_BY_ID.get(id);
}

export function evaluateQuestionAnswer(
  character: PersonCharacter,
  questionId: string
): boolean | null {
  const question = getQuestionById(questionId);
  if (!question) return null;
  return question.matches(character);
}

export function getIncompatibleCharacterIds(
  characters: PersonCharacter[],
  questionId: string,
  answer: boolean
): string[] {
  const question = getQuestionById(questionId);
  if (!question) return [];
  return characters
    .filter((char) => question.matches(char) !== answer)
    .map((char) => char.id);
}
