import { describe, expect, it } from "vitest";
import { BattleManager } from "@/features/battle";
import { loadDefaultGameContent } from "@/features/gameData";
import { createSeededRng } from "@/shared/utils/random";
import {
  contentWith,
  eventsOfType,
  fixture,
  makeBattle,
  playRound,
  teamOf3,
} from "./helpers";

const dummies = contentWith([
  fixture("dummy-a", { hp: 1000 }),
  fixture("dummy-b", { hp: 1000 }),
  fixture("dummy-c", { hp: 1000 }),
]);
const duel = (hero: string) =>
  makeBattle(
    [hero, "dummy-b", "dummy-c"],
    ["dummy-a", "dummy-b", "dummy-c"],
    dummies,
  );

describe("habilidades dos seis personagens", () => {
  it("Sora: BS causa 100% do Power e reduz pelo Armor (16 vs 0.12 → 14.08 → 14 em Alexandre)", () => {
    const b = makeBattle(
      ["sora", "kodiak", "jay"],
      ["alexandre", "cass", "jonathan-gold"],
    );
    const events = playRound(b, [
      ["player:sora", "sora-basic", "enemy:alexandre"],
    ]);
    expect(eventsOfType(events, "damage")[0].total).toBe(14);
    expect(b.getCharacter("player:sora")!.energy).toBe(2);
  });

  it("Jonathan: BS são 6 Acertos de 40%; SS são 5 Acertos de 30% em cada inimigo", () => {
    const b = duel("jonathan-gold");
    const basic = eventsOfType(
      playRound(b, [
        ["player:jonathan-gold", "jonathan-basic", "enemy:dummy-a"],
      ]),
      "damage",
    );
    expect(basic).toHaveLength(1);
    expect(basic[0].hits).toHaveLength(6);
    expect(basic[0].hits.map((hit) => hit.damage)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(basic[0].total).toBe(24);
    const jon = b.getCharacter("player:jonathan-gold")!;
    jon.energy = 8;
    const special = eventsOfType(
      playRound(b, [["player:jonathan-gold", "jonathan-special"]]),
      "damage",
    );
    expect(special).toHaveLength(3);
    expect(
      special.every(
        (e) => e.hits.length === 5 && e.hits.every((h) => h.damage === 3),
      ),
    ).toBe(true);
    expect(jon.energy).toBe(2); // 8 - 6 de custo, SS não gera energia
  });

  it("Alexandre: BS gera RAGE (máx. 6); Berserker soma 10% por RAGE e gasta tudo", () => {
    const b = duel("alexandre");
    const alex = b.getCharacter("player:alexandre")!;
    for (let i = 0; i < 8; i++)
      playRound(b, [["player:alexandre", "alexandre-basic", "enemy:dummy-a"]]);
    expect(alex.getResource("rage")).toBe(6);
    alex.energy = 6;
    const [hit] = eventsOfType(
      playRound(b, [
        ["player:alexandre", "alexandre-special", "enemy:dummy-a"],
      ]),
      "damage",
    );
    expect(hit.total).toBe(31); // 17 × 1.8 = 30.6 → 31
    expect(alex.getResource("rage")).toBe(0);
  });

  it("Kodiak: Stone Resistance dá +4% de Armor permanente no próprio Kodiak", () => {
    const b = duel("kodiak");
    const kodiak = b.getCharacter("player:kodiak")!;
    kodiak.energy = 5;
    playRound(b, [["player:kodiak", "kodiak-special"]]);
    expect(kodiak.armor).toBeCloseTo(0.19);
    expect(kodiak.energy).toBe(3); // 5 - 3 + 1
  });

  it("custos das SS: Sora 6 e Kodiak 3 (usáveis com a Energy exata, indisponíveis com 1 a menos)", () => {
    const b = makeBattle(
      ["sora", "kodiak", "jay"],
      ["alexandre", "cass", "jonathan-gold"],
    );
    b.startRound();
    for (const [id, cost] of [
      ["sora", 6],
      ["kodiak", 3],
    ] as const) {
      const character = b.getCharacter(`player:${id}`)!;
      character.energy = cost - 1;
      expect(b.planAction(character.instanceId, `${id}-special`)).toMatchObject(
        { ok: false, detail: "notEnoughEnergy" },
      );
      character.energy = cost;
      expect(b.planAction(character.instanceId, `${id}-special`)).toEqual({
        ok: true,
      });
    }
  });

  it("Jay: BS drena 1 de Energy do alvo; SS soma 1 de dano por Energy restante e atinge todos", () => {
    const b = duel("jay");
    const target = b.getCharacter("enemy:dummy-a")!;
    target.energy = 3;
    playRound(b, [["player:jay", "jay-basic", "enemy:dummy-a"]]);
    expect(target.energy).toBe(2);
    const jay = b.getCharacter("player:jay")!;
    jay.energy = 10; // paga 4 → sobram 6
    const hits = eventsOfType(
      playRound(b, [["player:jay", "jay-special"]]),
      "damage",
    );
    expect(hits).toHaveLength(3);
    expect(hits[0].total).toBe(19); // 16 × 0.8 + 6 = 18.8 → 19
  });

  it("Cass: Hunter's Mark subtrai 10 pontos de Armor e rouba 50% do dano, só para quem marcou", () => {
    const content = contentWith([
      fixture("armored", { armor: 0.4, hp: 1000 }),
      ...teamOf3("z"),
    ]);
    const b = makeBattle(
      ["cass", "z-a", "z-b"],
      ["armored", "z-c", "sora"],
      content,
    );
    const cass = b.getCharacter("player:cass")!;
    cass.energy = 4;
    cass.hp = 50;
    playRound(b, [["player:cass", "cass-special", "enemy:armored"]]);
    const events = playRound(b, [
      ["player:cass", "cass-basic", "enemy:armored"],
    ]);
    // Armor 40% - 10% = 30%: 14 × 1.0 × 0.70 = 9.8 → 10; lifesteal 5.
    const [hit] = eventsOfType(events, "damage");
    expect(hit.total).toBe(10);
    expect(cass.hp).toBe(55);
    const other = eventsOfType(
      playRound(b, [["player:z-a", "test-basic", "enemy:armored"]]),
      "damage",
    )[0];
    expect(other.total).toBe(6);
  });
});

describe("bot inimigo", () => {
  const team = ["sora", "kodiak", "jay"];
  const enemies = ["cass", "alexandre", "jonathan-gold"];

  it("escolhe BS por padrão e SS quando disponível, com alvo válido", () => {
    const manager = new BattleManager(
      loadDefaultGameContent(),
      team,
      enemies,
      createSeededRng(5),
    );
    manager.battle.getCharacter("enemy:cass")!.energy = 15;
    manager.startRound();
    const plan = (id: string) => manager.battle.getPlannedAction(id)!;
    expect(plan("enemy:cass").skillId).toBe("cass-special");
    expect(plan("enemy:alexandre").skillId).toBe("alexandre-basic");
    expect(plan("enemy:jonathan-gold").skillId).toBe("jonathan-basic");
    for (const id of ["enemy:cass", "enemy:alexandre"])
      expect(plan(id).targetId?.startsWith("player:")).toBe(true);
  });

  it("não planeja para personagens atordoados", () => {
    const manager = new BattleManager(
      loadDefaultGameContent(),
      team,
      enemies,
      createSeededRng(2),
    );
    const cass = manager.battle.getCharacter("enemy:cass")!;
    manager.battle.statuses.apply(cass, "stun", {
      source: cass,
      duration: 2,
      round: 0,
    });
    manager.startRound();
    expect(manager.battle.getPlannedAction("enemy:cass")).toBeUndefined();
  });
});

describe("batalha completa", () => {
  it("termina sempre com vitória ou derrota (bot vs bot, 40 sementes, equipes variadas)", () => {
    const content = loadDefaultGameContent();
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createSeededRng(seed);
      const manager = new BattleManager(
        content,
        BattleManager.pickBotTeam(content, rng),
        BattleManager.pickBotTeam(content, rng),
        rng,
      );
      let rounds = 0;
      while (manager.phase !== "finished" && rounds++ < 200) {
        manager.startRound();
        manager.autoPlanPlayer();
        expect(manager.canResolve).toBe(true);
        manager.resolveRound();
      }
      expect(manager.phase, `seed ${seed}`).toBe("finished");
      expect(["player", "enemy"]).toContain(manager.winner);
      const loser =
        manager.battle.teams[manager.winner === "player" ? "enemy" : "player"];
      expect(loser.isDefeated).toBe(true);
    }
  });

  it("o jogador consegue jogar uma rodada passo a passo pelo BattleManager", () => {
    const manager = new BattleManager(
      loadDefaultGameContent(),
      ["sora", "kodiak", "jay"],
      ["cass", "alexandre", "jonathan-gold"],
      createSeededRng(9),
    );
    manager.startRound();
    expect(manager.canResolve).toBe(false);
    expect(manager.getSnapshot().turnOrder).toHaveLength(6);
    for (const id of ["sora", "kodiak", "jay"])
      expect(
        manager.planAction(`player:${id}`, `${id}-basic`, "enemy:cass").ok,
      ).toBe(true);
    expect(manager.canResolve).toBe(true);
    let turns = 0;
    for (
      let t = manager.resolveNextTurn();
      t;
      t = t.roundComplete ? null : manager.resolveNextTurn()
    )
      turns++;
    expect(turns).toBe(6);
    expect(manager.phase).toBe("idle");
  });
});
