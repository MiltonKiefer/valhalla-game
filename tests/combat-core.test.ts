import { describe, expect, it } from "vitest";
import {
  contentWith,
  eventsOfType,
  fixture,
  makeBattle,
  playRound,
  teamOf3,
} from "./helpers";

const content = contentWith([...teamOf3("p"), ...teamOf3("e")]);
const newBattle = (seed = 1) =>
  makeBattle(["p-a", "p-b", "p-c"], ["e-a", "e-b", "e-c"], content, seed);

describe("energia", () => {
  it("começa em 0, BS gera e SS consome", () => {
    const b = newBattle();
    const a = b.getCharacter("player:p-a")!;
    expect(a.energy).toBe(0);
    playRound(b, [["player:p-a", "test-basic", "enemy:e-a"]]);
    expect(a.energy).toBe(1);
    a.energy = 5;
    playRound(b, [["player:p-a", "test-special", "enemy:e-a"]]);
    expect(a.energy).toBe(3);
  });

  it("é individual e limitada ao máximo", () => {
    const b = newBattle();
    const [a, other] = [
      b.getCharacter("player:p-a")!,
      b.getCharacter("player:p-b")!,
    ];
    a.energy = a.maxEnergy;
    playRound(b, [["player:p-a", "test-basic", "enemy:e-a"]]);
    expect(a.energy).toBe(a.maxEnergy);
    expect(other.energy).toBe(0);
  });
});

describe("disponibilidade de habilidades", () => {
  it("recusa SS sem energia suficiente", () => {
    const b = newBattle();
    b.startRound();
    expect(b.planAction("player:p-a", "test-special", "enemy:e-a")).toEqual({
      ok: false,
      reason: "skillUnavailable",
      detail: "notEnoughEnergy",
    });
  });

  it("exige alvo para habilidades individuais e valida o lado do alvo", () => {
    const b = newBattle();
    b.startRound();
    expect(b.planAction("player:p-a", "test-basic")).toEqual({
      ok: false,
      reason: "targetRequired",
    });
    expect(b.planAction("player:p-a", "test-basic", "player:p-b")).toEqual({
      ok: false,
      reason: "invalidTarget",
    });
    expect(b.planAction("player:p-a", "test-basic", "enemy:e-b").ok).toBe(true);
  });

  it("só permite planejar durante a fase de planejamento", () => {
    const b = newBattle();
    expect(b.planAction("player:p-a", "test-basic", "enemy:e-a")).toEqual({
      ok: false,
      reason: "wrongPhase",
    });
  });
});

describe("cooldown", () => {
  it("não diminui no turno de ativação; reduz ao fim do próximo turno do usuário", () => {
    const b = newBattle();
    const a = b.getCharacter("player:p-a")!;
    a.energy = 10;
    playRound(b, [["player:p-a", "test-special", "enemy:e-a"]]);
    expect(a.getCooldown("test-special")).toBe(1);

    b.startRound();
    expect(
      b.planAction("player:p-a", "test-special", "enemy:e-a"),
    ).toMatchObject({ ok: false, detail: "onCooldown" });
    b.planAction("player:p-a", "test-basic", "enemy:e-a");
    b.resolveRound();
    expect(a.getCooldown("test-special")).toBe(0);

    b.startRound();
    expect(b.planAction("player:p-a", "test-special", "enemy:e-a").ok).toBe(
      true,
    );
  });

  it("cooldown 0 pode ser usada todo turno", () => {
    const b = newBattle();
    playRound(b, [["player:p-a", "test-basic", "enemy:e-a"]]);
    expect(b.getCharacter("player:p-a")!.getCooldown("test-basic")).toBe(0);
  });
});

describe("speed e ordem de ação", () => {
  it("ordena do maior para o menor Speed dentro do intervalo de cada personagem", () => {
    const c = contentWith([
      fixture("slow", { speed: { min: 1, max: 2 } }),
      fixture("mid", { speed: { min: 5, max: 6 } }),
      fixture("fast", { speed: { min: 9, max: 10 } }),
      ...teamOf3("x"),
    ]);
    for (let seed = 1; seed <= 20; seed++) {
      const b = makeBattle(
        ["slow", "mid", "fast"],
        ["x-a", "x-b", "x-c"],
        c,
        seed,
      );
      const order = eventsOfType(b.startRound(), "roundStarted")[0].order;
      const speeds = order.map((o) => o.speed);
      expect([...speeds].sort((a, z) => z - a)).toEqual(speeds);
      const of = (id: string) => order.find((o) => o.characterId === id)!.speed;
      expect(of("player:fast")).toBeGreaterThanOrEqual(9);
      expect(of("player:slow")).toBeLessThanOrEqual(2);
    }
  });

  it("sorteia novamente o Speed a cada rodada", () => {
    const c = contentWith([
      fixture("r", { speed: { min: 1, max: 100 } }),
      fixture("r2"),
      fixture("r3"),
      ...teamOf3("x"),
    ]);
    const b = makeBattle(["r", "r2", "r3"], ["x-a", "x-b", "x-c"], c, 3);
    const first = eventsOfType(b.startRound(), "roundStarted")[0].order.find(
      (o) => o.characterId === "player:r",
    )!.speed;
    b.resolveRound();
    const second = eventsOfType(b.startRound(), "roundStarted")[0].order.find(
      (o) => o.characterId === "player:r",
    )!.speed;
    expect(second).not.toBe(first);
  });

  it("desempata ao acaso apenas entre os empatados", () => {
    const firsts = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const b = makeBattle(
        ["p-a", "p-b", "p-c"],
        ["e-a", "e-b", "e-c"],
        content,
        seed,
      );
      firsts.add(
        eventsOfType(b.startRound(), "roundStarted")[0].order[0].characterId,
      );
    }
    expect(firsts.size).toBeGreaterThan(1); // todos empatados: qualquer um pode abrir

    const c = contentWith([
      fixture("quick", { speed: { min: 50, max: 50 } }),
      ...teamOf3("x"),
      ...teamOf3("e"),
    ]);
    for (let seed = 1; seed <= 10; seed++) {
      const b = makeBattle(
        ["quick", "x-a", "x-b"],
        ["e-a", "e-b", "e-c"],
        c,
        seed,
      );
      expect(
        eventsOfType(b.startRound(), "roundStarted")[0].order[0].characterId,
      ).toBe("player:quick");
    }
  });

  it("resolve as ações na ordem sorteada", () => {
    const c = contentWith([
      fixture("s1", { speed: { min: 30, max: 30 } }),
      fixture("s2", { speed: { min: 20, max: 20 } }),
      fixture("s3", { speed: { min: 10, max: 10 } }),
      ...teamOf3("e"),
    ]);
    const b = makeBattle(["s3", "s1", "s2"], ["e-a", "e-b", "e-c"], c);
    const events = playRound(
      b,
      ["s3", "s1", "s2"].map(
        (id) =>
          [`player:${id}`, "test-basic", "enemy:e-a"] as [
            string,
            string,
            string,
          ],
      ),
    );
    expect(eventsOfType(events, "skillUsed").map((e) => e.actorId)).toEqual([
      "player:s1",
      "player:s2",
      "player:s3",
    ]);
  });
});

describe("dano com armor", () => {
  it("aplica a fórmula e não deixa HP negativo", () => {
    const c = contentWith([
      fixture("atk", { power: 20 }),
      fixture("tank", { armor: 0.25, hp: 10 }),
      fixture("t2"),
      fixture("t3"),
      ...teamOf3("x"),
    ]);
    const b = makeBattle(["atk", "x-a", "x-b"], ["tank", "t2", "t3"], c);
    const events = playRound(b, [["player:atk", "test-basic", "enemy:tank"]]);
    expect(eventsOfType(events, "damage")[0].hits[0].damage).toBe(10); // 20 - 25% = 15, limitado ao HP restante (10)
    expect(b.getCharacter("enemy:tank")!.hp).toBe(0);
  });
});
