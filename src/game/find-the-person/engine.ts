import {
  FIND_THE_PERSON_CHARACTERS,
  PersonCharacter,
  getCharacterById,
} from "@/game/find-the-person/characters";
import {
  FIND_THE_PERSON_QUESTIONS,
  evaluateQuestionAnswer,
  getIncompatibleCharacterIds,
  getQuestionById,
} from "@/game/find-the-person/questions";

export type AiDifficulty = "easy" | "medium" | "hard";

export interface TurnLogEntry {
  seq: number;
  actorId: string;
  actorName: string;
  type: "question" | "guess";
  questionId?: string;
  questionText?: string;
  answer?: boolean;
  targetCharacterId?: string;
  targetCharacterName?: string;
  correct?: boolean;
  timestamp: number;
}

export function cryptoRandomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function pickRandomCharacter(): PersonCharacter {
  return FIND_THE_PERSON_CHARACTERS[
    cryptoRandomIndex(FIND_THE_PERSON_CHARACTERS.length)
  ];
}

export function computeQuestionAnswer(
  secretCharacterId: string,
  questionId: string
): boolean | null {
  const character = getCharacterById(secretCharacterId);
  if (!character) return null;
  return evaluateQuestionAnswer(character, questionId);
}

export function findIncompatibleIdsForHistory(
  askedAnswers: Array<{ questionId: string; answer: boolean }>
): Set<string> {
  const incompatible = new Set<string>();
  for (const item of askedAnswers) {
    const ids = getIncompatibleCharacterIds(
      FIND_THE_PERSON_CHARACTERS,
      item.questionId,
      item.answer
    );
    for (const id of ids) {
      incompatible.add(id);
    }
  }
  return incompatible;
}

export type AiDecision =
  | { type: "guess"; characterId: string }
  | { type: "question"; questionId: string };

/**
 * Computes the AI's next move strictly using remaining compatible candidates
 * and actual character attributes.
 */
export function decideAiTurn(
  difficulty: AiDifficulty,
  aiCandidateIds: string[],
  aiAskedQuestionIds: string[]
): AiDecision {
  const candidateChars = aiCandidateIds
    .map((id) => getCharacterById(id))
    .filter((c): c is PersonCharacter => Boolean(c));

  const pool =
    candidateChars.length > 0 ? candidateChars : FIND_THE_PERSON_CHARACTERS;

  if (pool.length === 1) {
    return { type: "guess", characterId: pool[0].id };
  }

  // Easy AI may occasionally take a premature guess when down to 2-3 candidates
  if (difficulty === "easy" && pool.length <= 3 && cryptoRandomIndex(4) === 0) {
    return {
      type: "guess",
      characterId: pool[cryptoRandomIndex(pool.length)].id,
    };
  }

  // Medium AI guesses if down to 2 candidates with 50% probability
  if (difficulty === "medium" && pool.length === 2 && cryptoRandomIndex(2) === 0) {
    return {
      type: "guess",
      characterId: pool[cryptoRandomIndex(pool.length)].id,
    };
  }

  const askedSet = new Set(aiAskedQuestionIds);
  const availableQuestions = FIND_THE_PERSON_QUESTIONS.filter(
    (q) => !askedSet.has(q.id)
  );

  if (availableQuestions.length === 0) {
    return {
      type: "guess",
      characterId: pool[cryptoRandomIndex(pool.length)].id,
    };
  }

  if (difficulty === "easy") {
    const picked =
      availableQuestions[cryptoRandomIndex(availableQuestions.length)];
    return { type: "question", questionId: picked.id };
  }

  // Score questions by how evenly they split the remaining candidates
  const scored = availableQuestions.map((q) => {
    let yesCount = 0;
    for (const char of pool) {
      if (q.matches(char)) yesCount += 1;
    }
    const noCount = pool.length - yesCount;
    const minBranch = Math.min(yesCount, noCount);
    const balanceDiff = Math.abs(yesCount - noCount);
    return { q, minBranch, balanceDiff };
  });

  const useful = scored.filter((item) => item.minBranch > 0);
  if (useful.length === 0) {
    return {
      type: "guess",
      characterId: pool[cryptoRandomIndex(pool.length)].id,
    };
  }

  useful.sort((a, b) => a.balanceDiff - b.balanceDiff);

  if (difficulty === "hard") {
    const bestDiff = useful[0].balanceDiff;
    const optimal = useful.filter((u) => u.balanceDiff === bestDiff);
    return {
      type: "question",
      questionId: optimal[cryptoRandomIndex(optimal.length)].q.id,
    };
  }

  // Medium difficulty: choose randomly from the top half of informative questions
  const sliceCount = Math.max(1, Math.ceil(useful.length * 0.45));
  const mediumPool = useful.slice(0, sliceCount);
  return {
    type: "question",
    questionId: mediumPool[cryptoRandomIndex(mediumPool.length)].q.id,
  };
}

export function getQuestionLabel(questionId: string): string {
  return getQuestionById(questionId)?.text ?? questionId;
}
