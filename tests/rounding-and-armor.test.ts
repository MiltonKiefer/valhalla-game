import { describe, expect, it } from "vitest";
import { calculateFinalDamage, effectiveArmor } from "@/features/characters";
import { roundGameValue } from "@/shared/utils/rounding";
import {
  contentWith,
  eventsOfType,
  fixture,
  makeBattle,
  playRound,
  teamOf3,
} from "./helpers";

describe("roundGameValue", () => {
  it("arredonda meio para cima", () => {
    expect(roundGameValue(14.3)).toBe(14);
    expect(roundGameValue(14.49)).toBe(14);
    expect(roundGameValue(14.5)).toBe(15);
    expect(roundGameValue(17.000000000000004)).toBe(17);
    expect(roundGameValue(2.4999999999999996 + 0.0000000000000004)).toBe(3);
  });
  it("nunca arredonda um valor positivo para zero", () => {
    expect(roundGameValue(0.3)).toBe(1);
    expect(roundGameValue(0.01)).toBe(1);
  });
  it("zero e negativos viram zero", () => {
    expect(roundGameValue(0)).toBe(0);
    expect(roundGameValue(-2)).toBe(0);
  });
});

describe("dano inteiro", () => {
  it("calculateFinalDamage sempre devolve inteiro", () => {
    expect(calculateFinalDamage(16, 0.12)).toBe(14); // 14.08
    expect(calculateFinalDamage(5, 0.09)).toBe(5); // 4.55
    expect(calculateFinalDamage(1, 0.9)).toBe(1); // 0.1 nunca vira 0
  });

  it("Jonathan contra 9% de Armor: cada tiro é inteiro e o total é a soma", () => {
    const b = makeBattle(
      ["jonathan-gold", "sora", "kodiak"],
      ["jonathan-gold", "cass", "jay"],
    );
    const [hit] = eventsOfType(
      playRound(b, [
        ["player:jonathan-gold", "jonathan-basic", "enemy:jonathan-gold"],
      ]),
      "damage",
    );
    expect(hit.hits.map((h) => h.damage)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(hit.total).toBe(30);
    expect(b.getCharacter("enemy:jonathan-gold")!.hp).toBe(55);
  });
});

describe("Armor aditiva", () => {
  it("penetração subtrai pontos e não deixa a Armor negativa", () => {
    expect(effectiveArmor(0.1, 0.1)).toBe(0);
    expect(effectiveArmor(0.06, 0.1)).toBe(0);
    expect(effectiveArmor(0.15, 0.1)).toBeCloseTo(0.05);
    expect(effectiveArmor(0.4, 0.1)).toBeCloseTo(0.3);
  });

  it("Cass marcada contra Kodiak reduz a armadura de 15% para 5% (15 - 10)", () => {
    const b = makeBattle(
      ["cass", "sora", "jay"],
      ["kodiak", "alexandre", "jonathan-gold"],
    );
    const cass = b.getCharacter("player:cass")!;
    cass.energy = 4;
    playRound(b, [["player:cass", "cass-special", "enemy:kodiak"]]);
    const [hit] = eventsOfType(
      playRound(b, [["player:cass", "cass-basic", "enemy:kodiak"]]),
      "damage",
    );
    expect(hit.total).toBe(13); // 14 × 1.0 × 0.95 = 13.3 → 13 (sem marca: 11.9 → 12)
  });

  it("penetração maior que a Armor não aumenta o dano além do bruto", () => {
    const content = contentWith([
      fixture("soft", { armor: 0.06, hp: 1000 }),
      ...teamOf3("z"),
    ]);
    const b = makeBattle(
      ["cass", "z-a", "z-b"],
      ["soft", "z-c", "sora"],
      content,
    );
    const cass = b.getCharacter("player:cass")!;
    cass.energy = 4;
    playRound(b, [["player:cass", "cass-special", "enemy:soft"]]);
    const [hit] = eventsOfType(
      playRound(b, [["player:cass", "cass-basic", "enemy:soft"]]),
      "damage",
    );
    expect(hit.total).toBe(14); // Armor 6% - 10% → 0: dano bruto (14 × 1.0)
  });

  it("buffs de Armor somam (Kodiak 15% + Squire 12% = 27%)", () => {
    const b = makeBattle(
      ["sora", "kodiak", "jay"],
      ["alexandre", "cass", "jonathan-gold"],
    );
    const sora = b.getCharacter("player:sora")!;
    sora.energy = 7;
    playRound(b, [["player:sora", "sora-special"]]);
    expect(b.getCharacter("player:kodiak")!.armor).toBeCloseTo(0.27);
  });
});

describe("cura inteira", () => {
  it("lifesteal arredonda e HP continua inteiro", () => {
    const b = makeBattle(
      ["cass", "sora", "jay"],
      ["kodiak", "alexandre", "jonathan-gold"],
    );
    const cass = b.getCharacter("player:cass")!;
    cass.energy = 4;
    cass.hp = 40;
    playRound(b, [["player:cass", "cass-special", "enemy:kodiak"]]);
    playRound(b, [["player:cass", "cass-basic", "enemy:kodiak"]]);
    expect(Number.isInteger(cass.hp)).toBe(true);
    for (const c of b.characters) {
      expect(Number.isInteger(c.hp)).toBe(true);
      expect(Number.isInteger(c.energy)).toBe(true);
    }
  });
});
