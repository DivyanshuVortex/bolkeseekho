// tests/numbers.test.ts — number parsing, fractions, equivalence, wrong patterns

import { describe, it, expect } from "vitest";
import { parseNumberToken, parseNumbersAndFractions } from "@/lib/answers/numbers";
import { evaluate } from "@/lib/answers/evaluate";
import { answerCrossQuestionOffline } from "@/lib/answers/crossQuestions";
import { LIBRARY_LESSONS } from "@/lib/lessons";

describe("parseNumbersAndFractions", () => {
  it("parses English, Hinglish, and Devanagari numbers", () => {
    expect(parseNumbersAndFractions("das").numbers).toContain(10);
    expect(parseNumbersAndFractions("छह").numbers).toContain(6);
    expect(parseNumbersAndFractions("twenty four").numbers).toContain(24);
    expect(parseNumbersAndFractions("१०").numbers).toContain(10);
  });

  it("parses slash fractions and Devanagari slash fractions", () => {
    expect(parseNumbersAndFractions("2/8").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("२/८").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("३ बटे ८").fractions).toContainEqual({ num: 3, den: 8 });
    expect(parseNumbersAndFractions("3बटे8").fractions).toContainEqual({ num: 3, den: 8 });
    expect(parseNumberToken("३")).toBe(3);
  });

  it("parses Hindi and English spoken fraction forms", () => {
    expect(parseNumbersAndFractions("do bata aath").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("दो बटा आठ").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("2 by 8").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("2 upon 8").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("2 over 8").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("aath mein se do").fractions).toContainEqual({ num: 2, den: 8 });
    expect(parseNumbersAndFractions("aath ka do").fractions).toContainEqual({ num: 2, den: 8 });
  });

  it("parses word fractions", () => {
    expect(parseNumbersAndFractions("one fourth").fractions).toContainEqual({ num: 1, den: 4 });
    expect(parseNumbersAndFractions("ek chauthai").fractions).toContainEqual({ num: 1, den: 4 });
    expect(parseNumbersAndFractions("aadha").fractions).toContainEqual({ num: 1, den: 2 });
    expect(parseNumbersAndFractions("tihai").fractions).toContainEqual({ num: 1, den: 3 });
    expect(parseNumbersAndFractions("paun").fractions).toContainEqual({ num: 3, den: 4 });
  });
});

describe("evaluate against robotics and fraction expectations", () => {
  const q = LIBRARY_LESSONS.robotics!.question!;
  const fracExpected = { kind: "fraction" as const, num: 2, den: 8, acceptEquivalent: true };
  const fracWrong = [
    { match: { kind: "number" as const, value: 10 }, misconception: "added-the-numbers" },
    { match: { kind: "number" as const, value: 6 }, misconception: "subtracted-leftover-count" },
    { match: { kind: "number" as const, value: 4 }, misconception: "divided-instead-of-fraction" },
    { match: { kind: "fraction" as const, num: 8, den: 2, acceptEquivalent: false }, misconception: "inverted-fraction" },
    { match: { kind: "number" as const, value: 2 }, misconception: "gave-count-not-fraction" },
  ];

  it("evaluates robotics expected answer and misconception patterns", () => {
    expect(evaluate("CPU chip", q.expected, q.wrong)).toEqual({ verdict: "correct" });
    expect(evaluate("sensors", q.expected, q.wrong)).toEqual({
      verdict: "wrong",
      misconception: "named-sensor-not-brain",
    });
  });

  it("accepts 2/8 and all spoken equivalents (including 1/4)", () => {
    for (const ans of ["do bata aath", "2/8", "one fourth", "ek chauthai", "aath mein se do", "2 upon 8"]) {
      expect(evaluate(ans, fracExpected, fracWrong)).toEqual({ verdict: "correct" });
    }
  });

  it("detects every known fraction misconception pattern", () => {
    expect(evaluate("das", fracExpected, fracWrong)).toEqual({
      verdict: "wrong",
      misconception: "added-the-numbers",
    });
    expect(evaluate("chhe", fracExpected, fracWrong)).toEqual({
      verdict: "wrong",
      misconception: "subtracted-leftover-count",
    });
    expect(evaluate("4", fracExpected, fracWrong)).toEqual({
      verdict: "wrong",
      misconception: "divided-instead-of-fraction",
    });
    expect(evaluate("8/2", fracExpected, fracWrong)).toEqual({
      verdict: "wrong",
      misconception: "inverted-fraction",
    });
    expect(evaluate("2", fracExpected, fracWrong)).toEqual({
      verdict: "wrong",
      misconception: "gave-count-not-fraction",
    });
  });

  it("matches keywords on skeletons across scripts", () => {
    const exp = { kind: "keywords" as const, anyOf: ["evaporation", "vaashpikaran", "वाष्पीकरण"] };
    expect(evaluate("Evaporation kehte hain", exp, [])).toEqual({ verdict: "correct" });
    expect(evaluate("इसे वाष्पीकरण कहते हैं", exp, [])).toEqual({ verdict: "correct" });
    expect(evaluate("vashpikaran", exp, [])).toEqual({ verdict: "correct" });
  });

  it("evaluates solar-system showcase expected answers and wrong patterns", () => {
    const solarQ = LIBRARY_LESSONS["solar-system"]!.question!;
    expect(evaluate("Budh grah", solarQ.expected, solarQ.wrong)).toEqual({ verdict: "correct" });
    expect(evaluate("earth", solarQ.expected, solarQ.wrong)).toEqual({
      verdict: "wrong",
      misconception: "guessed-earth",
    });
  });

  it("answers offline cross-questions (e.g. biggest/smallest planet, fraction size)", () => {
    const big = answerCrossQuestionOffline("solar-system", "Which planet is the biggest?");
    expect(big.matched).toBe(true);
    expect(big.answer.en).toContain("Jupiter");

    const small = answerCrossQuestionOffline("solar-system", "sabse chhota grah kaunsa hai?");
    expect(small.matched).toBe(true);
    expect(small.answer.roman).toContain("Mercury");

    const photo = answerCrossQuestionOffline("photosynthesis", "What does chlorophyll do?");
    expect(photo.matched).toBe(true);
    expect(photo.answer.en).toContain("chlorophyll");

    const water = answerCrossQuestionOffline(undefined, "Explain condensation in clouds");
    expect(water.matched).toBe(true);
    expect(water.visual?.type).toBe("bundle");

    const circuit = answerCrossQuestionOffline("electricity", "series vs parallel circuit");
    expect(circuit.matched).toBe(true);
    expect(circuit.answer.en).toContain("parallel");
  });
});

