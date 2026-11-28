// tests/numbers.test.ts — number parsing, fractions, equivalence, wrong patterns

import { describe, it, expect } from "vitest";
import { parseNumbersAndFractions } from "@/lib/answers/numbers";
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

describe("evaluate against fractions lesson question", () => {
  const q = LIBRARY_LESSONS.fractions!.question;

  it("accepts 2/8 and all spoken equivalents (including 1/4)", () => {
    for (const ans of ["do bata aath", "2/8", "one fourth", "ek chauthai", "aath mein se do", "2 upon 8"]) {
      expect(evaluate(ans, q.expected, q.wrong)).toEqual({ verdict: "correct" });
    }
  });

  it("detects every known misconception pattern", () => {
    expect(evaluate("das", q.expected, q.wrong)).toEqual({
      verdict: "wrong",
      misconception: "added-the-numbers",
    });
    expect(evaluate("chhe", q.expected, q.wrong)).toEqual({
      verdict: "wrong",
      misconception: "subtracted-leftover-count",
    });
    expect(evaluate("4", q.expected, q.wrong)).toEqual({
      verdict: "wrong",
      misconception: "divided-instead-of-fraction",
    });
    expect(evaluate("8/2", q.expected, q.wrong)).toEqual({
      verdict: "wrong",
      misconception: "inverted-fraction",
    });
    expect(evaluate("2", q.expected, q.wrong)).toEqual({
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

  it("evaluates lessons 2–5 expected answers and wrong patterns", () => {
    const lightQ = LIBRARY_LESSONS.light!.question;
    expect(evaluate("deewar par parchhai banegi", lightQ.expected, lightQ.wrong)).toEqual({ verdict: "correct" });
    expect(evaluate("roshni", lightQ.expected, lightQ.wrong)).toEqual({
      verdict: "wrong",
      misconception: "confused-light-with-shadow",
    });

    const solarQ = LIBRARY_LESSONS["solar-system"]!.question;
    expect(evaluate("Budh grah", solarQ.expected, solarQ.wrong)).toEqual({ verdict: "correct" });
    expect(evaluate("earth", solarQ.expected, solarQ.wrong)).toEqual({
      verdict: "wrong",
      misconception: "guessed-earth",
    });

    const photoQ = LIBRARY_LESSONS.photosynthesis!.question;
    expect(evaluate("carbon dioxide", photoQ.expected, photoQ.wrong)).toEqual({ verdict: "correct" });
    expect(evaluate("oxygen", photoQ.expected, photoQ.wrong)).toEqual({
      verdict: "wrong",
      misconception: "mixed-up-intake-and-output",
    });

    const waterQ = LIBRARY_LESSONS["water-cycle"]!.question;
    expect(evaluate("vaashpikaran", waterQ.expected, waterQ.wrong)).toEqual({ verdict: "correct" });
    expect(evaluate("condensation", waterQ.expected, waterQ.wrong)).toEqual({
      verdict: "wrong",
      misconception: "mixed-up-evaporation-condensation",
    });
  });

  it("answers offline cross-questions (e.g. biggest/smallest planet, fraction size)", () => {
    const big = answerCrossQuestionOffline("solar-system", "Which planet is the biggest?");
    expect(big.matched).toBe(true);
    expect(big.answer.en).toContain("Jupiter");

    const small = answerCrossQuestionOffline("solar-system", "sabse chhota grah kaunsa hai?");
    expect(small.matched).toBe(true);
    expect(small.answer.roman).toContain("Mercury");

    const frac = answerCrossQuestionOffline("fractions", "which is bigger 1/2 or 1/4?");
    expect(frac.matched).toBe(true);
    expect(frac.answer.en).toContain("1/2");
  });
});

