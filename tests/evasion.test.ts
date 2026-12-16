import { describe, expect, it } from "vitest";
import {
  Character,
  EVASION_MAX,
  rollHit,
  type CharacterConfig,
} from "@/features/characters";
import {
  getDefaultRawGameData,
  loadDefaultGameContent,
  validateGameData,
} from "@/features/gameData";
import { executeSkill, Skill, type SkillDefinition } from "@/features/skills";
import { StatusManager, type StatusDefinition } from "@/features/statuses";
import type { BattleEvent } from "@/shared/types";
import {
  contentWith,
  eventsOfType,
  fixture,
  makeBattle,
  playRound,
  rollsRng,
  teamOf3,
} from "./helpers";

/** Modificador genérico de Evasion, como o armor-boost faz com a Armor. */
const evasionBoost: StatusDefinition = {
  id: "evasion-boost-test",
  name: "Evasion Boost",
  description: "",
  polarity: "positive",
  stacking: "stack",
  modifiers: [{ type: "stat", stat: "evasion" }],
};

function withEvasion(base: number, ...modifiers: number[]): Character {
  const character = new Character(fixture("x", { evasion: base }), "player", 0);
  character.statuses = modifiers.map((intensity) => ({
    definition: evasionBoost,
    sourceId: "player:x",
    remaining: null,
    intensity,
    appliedRound: 0,
  }));
  return character;
}

describe("Evasion: atributo", () => {
  it("usa os valores definidos para cada personagem", () => {
    const evasion = Object.fromEntries(
      loadDefaultGameContent()
        .characters.list()
        .map((c) => [c.id, c.stats.evasion]),
    );
    expect(evasion).toEqual({
      sora: 10,
      kodiak: 4,
      alexandre: 6,
      jay: 18,
      "jonathan-gold": 12,
      cass: 18,
    });
  });

  it("soma modificadores em pontos, como a Armor (Jay 18 + 10 = 28)", () => {
    expect(withEvasion(18).evasion).toBe(18);
    expect(withEvasion(18, 10).evasion).toBe(28);
    expect(withEvasion(18, 10, -5).evasion).toBe(23);
  });

  it("fica entre 0 e 99", () => {
    expect(withEvasion(95, 10).evasion).toBe(EVASION_MAX);
    expect(withEvasion(4, -10).evasion).toBe(0);
  });

  it("é inteira, com o arredondamento do jogo (10 + 2,5 = 13)", () => {
    expect(withEvasion(10, 2.5).evasion).toBe(13);
    expect(withEvasion(10, 2.4).evasion).toBe(12);
  });
});

describe("Evasion: validação dos dados", () => {
  const withSoraEvasion = (evasion: unknown) => {
    const raw = getDefaultRawGameData();
    const [sora, ...rest] = raw.characters as {
      stats: Record<string, unknown>;
    }[];
    const stats = { ...sora.stats, evasion };
    if (evasion === undefined) delete stats.evasion;
    return validateGameData({
      ...raw,
      characters: [{ ...sora, stats }, ...rest],
    }).join("\n");
  };

  it("aceita inteiros de 0 a 99", () => {
    expect(withSoraEvasion(0)).toBe("");
    expect(withSoraEvasion(99)).toBe("");
  });

  it.each([[undefined], [12.5], [-1], [100], ["10"]])(
    "recusa evasion = %s",
    (value) => {
      expect(withSoraEvasion(value)).toMatch(
        /stats\.evasion must be an integer between 0 and 99/,
      );
    },
  );

  it('aceita "evasion" como atributo de modificador de Status', () => {
    const raw = getDefaultRawGameData();
    const status = {
      id: "evasion-boost-test",
      name: "x",
      description: "",
      polarity: "positive",
      stacking: "stack",
      modifiers: [{ type: "stat", stat: "evasion" }],
    };
    expect(
      validateGameData({ ...raw, statuses: [...raw.statuses, status] }),
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Sorteio por Acerto (Etapa 3). Os testes executam a habilidade direto, com rolagens fixas.
// ---------------------------------------------------------------------------

const content = loadDefaultGameContent();

/** Personagem real (ou de teste) com atributos sobrescritos. */
function unit(
  id: string,
  team: "player" | "enemy",
  stats: Partial<CharacterConfig["stats"]> = {},
  base?: CharacterConfig,
): Character {
  const config = base ?? content.characters.get(id);
  return new Character(
    { ...config, id, stats: { ...config.stats, ...stats } },
    team,
    0,
  );
}

/** Executa a habilidade com as rolagens dadas e confere que todas foram consumidas. */
function cast(
  skill: string | SkillDefinition,
  user: Character,
  targets: Character[],
  rolls: number[] = [],
): BattleEvent[] {
  const events: BattleEvent[] = [];
  const rng = rollsRng(rolls);
  const statusManager = new StatusManager((id) => content.statuses.get(id));
  const resolved =
    typeof skill === "string" ? content.skills.get(skill) : new Skill(skill);
  executeSkill(resolved, {
    user,
    targets,
    round: 1,
    statusManager,
    rng,
    emit: (e) => events.push(e),
  });
  expect(() => rng.next()).toThrow(/sem rolagens/); // nenhuma rolagem sobrando nem faltando
  return events;
}

const outcomes = (events: BattleEvent[]) =>
  eventsOfType(events, "damage").flatMap((e) => e.hits.map((h) => h.outcome));

describe("Esquiva: rollHit", () => {
  it("1 a 100: acima da Evasion acerta, abaixo desvia, igual é Parry", () => {
    expect(rollHit(rollsRng([19]), 18)).toBe("hit");
    expect(rollHit(rollsRng([17]), 18)).toBe("dodge");
    expect(rollHit(rollsRng([1]), 18)).toBe("dodge");
    expect(rollHit(rollsRng([18]), 18)).toBe("parry");
  });

  it("com 99 (teto), só a rolagem 100 acerta", () => {
    expect(rollHit(rollsRng([100]), 99)).toBe("hit");
    expect(rollHit(rollsRng([98]), 99)).toBe("dodge");
    expect(rollHit(rollsRng([99]), 99)).toBe("parry");
  });

  it("Evasion 0 ou golpe não desviável: sempre acerta, sem consumir o Rng", () => {
    const rng = rollsRng([]);
    expect(rollHit(rng, 0)).toBe("hit");
    expect(rollHit(rng, 99, true)).toBe("hit");
  });

  it("a chance total de desviar é igual à Evasion", () => {
    const results = Array.from({ length: 100 }, (_, i) =>
      rollHit(rollsRng([i + 1]), 18),
    );
    expect(results.filter((r) => r === "dodge")).toHaveLength(17);
    expect(results.filter((r) => r === "parry")).toHaveLength(1);
    expect(results.filter((r) => r === "hit")).toHaveLength(82);
  });
});

describe("Esquiva: Ataques", () => {
  it("alvo com Evasion 0 não sorteia: Sora BS causa 16 e ganha +2", () => {
    const sora = unit("sora", "player");
    const target = unit("dummy", "enemy", { evasion: 0 }, fixture("dummy"));
    const events = cast("sora-basic", sora, [target]);
    expect(eventsOfType(events, "damage")[0].hits).toEqual([
      { outcome: "hit", damage: 16 },
    ]);
    expect(sora.energy).toBe(2);
  });

  it("Sora BS no Jay (18): rolagem 19 acerta 16 e Sora ganha +2", () => {
    const sora = unit("sora", "player");
    const jay = unit("jay", "enemy");
    cast("sora-basic", sora, [jay], [19]);
    expect(jay.hp).toBe(65 - 16);
    expect(sora.energy).toBe(2);
  });

  it("Sora BS no Jay: rolagem 17 é desvio, sem dano e sem o ganho de Energy", () => {
    const sora = unit("sora", "player");
    const jay = unit("jay", "enemy");
    const events = cast("sora-basic", sora, [jay], [17]);
    expect(eventsOfType(events, "damage")[0]).toMatchObject({
      hits: [{ outcome: "dodge", damage: 0 }],
      total: 0,
    });
    expect(jay.hp).toBe(65);
    expect(sora.energy).toBe(0);
    expect(eventsOfType(events, "parry")).toHaveLength(0);
  });

  it("Parry (rolagem = Evasion): Jay com 50 HP e 3 Energy fica com 55 e 4; Sora não ganha Energy", () => {
    const sora = unit("sora", "player");
    const jay = unit("jay", "enemy");
    jay.hp = 50;
    jay.energy = 3;
    const events = cast("sora-basic", sora, [jay], [18]);
    expect(outcomes(events)).toEqual(["parry"]);
    expect(eventsOfType(events, "parry")).toEqual([
      {
        type: "parry",
        characterId: jay.instanceId,
        sourceId: sora.instanceId,
        healed: 5,
        energyGained: 1,
        hpAfter: 55,
        energyAfter: 4,
      },
    ]);
    expect(sora.energy).toBe(0);
  });

  it("Parry respeita os máximos: com HP e Energy cheios, não cura nem ganha", () => {
    const sora = unit("sora", "player");
    const jay = unit("jay", "enemy");
    jay.energy = 12;
    const [parry] = eventsOfType(
      cast("sora-basic", sora, [jay], [18]),
      "parry",
    );
    expect(parry).toMatchObject({
      healed: 0,
      energyGained: 0,
      hpAfter: 65,
      energyAfter: 12,
    });
  });

  it("Jonathan BS na Cass (18): cada bala sorteia; dois Parry no mesmo Ataque, sem limite", () => {
    const jonathan = unit("jonathan-gold", "player");
    const cass = unit("cass", "enemy");
    cass.hp = 60;
    // 50 acerta, 5 desvia, 18 Parry, 18 Parry, 90 acerta, 1 desvia. Cada bala: 10 × 0,5 × 0,94 = 4,7 → 5.
    const events = cast(
      "jonathan-basic",
      jonathan,
      [cass],
      [50, 5, 18, 18, 90, 1],
    );
    const [damage] = eventsOfType(events, "damage");
    expect(damage.hits).toEqual([
      { outcome: "hit", damage: 5 },
      { outcome: "dodge", damage: 0 },
      { outcome: "parry", damage: 0 },
      { outcome: "parry", damage: 0 },
      { outcome: "hit", damage: 5 },
      { outcome: "dodge", damage: 0 },
    ]);
    expect(damage.total).toBe(10);
    // 60 − 5 + 5 + 5 − 5 = 60; o evento damage traz o HP final.
    expect(damage.hpAfter).toBe(60);
    expect(
      eventsOfType(events, "parry").map((p) => [p.hpAfter, p.energyAfter]),
    ).toEqual([
      [60, 1],
      [65, 2],
    ]);
    // Os eventos de Parry vêm logo depois do damage.
    const types = events.map((e) => e.type);
    expect(
      types.slice(types.indexOf("damage"), types.indexOf("damage") + 3),
    ).toEqual(["damage", "parry", "parry"]);
    expect(jonathan.energy).toBe(2);
  });

  it("Jonathan BS com as 6 balas desviadas: total 0 e sem o ganho de Energy", () => {
    const jonathan = unit("jonathan-gold", "player");
    const cass = unit("cass", "enemy");
    const events = cast("jonathan-basic", jonathan, [cass], [1, 2, 3, 4, 5, 6]);
    expect(eventsOfType(events, "damage")[0].total).toBe(0);
    expect(jonathan.energy).toBe(0);
  });

  it("Thunder Strike: cada inimigo sorteia sozinho", () => {
    const jay = unit("jay", "player");
    jay.energy = 4;
    const foes = [
      unit("sora", "enemy"),
      unit("cass", "enemy"),
      unit("kodiak", "enemy"),
    ];
    foes[1] = new Character({ ...foes[1].config, id: "cass-2" }, "enemy", 1);
    foes[2] = new Character({ ...foes[2].config, id: "kodiak-3" }, "enemy", 2);
    const events = cast("jay-special", jay, foes, [50, 1, 50]);
    expect(
      eventsOfType(events, "damage").map((e) => e.hits[0].outcome),
    ).toEqual(["hit", "dodge", "hit"]);
    expect(foes[1].hp).toBe(80);
  });
});

describe("Esquiva: efeitos e custos", () => {
  it("Shocking Grasp desviado: sem dano, sem dreno e sem +3", () => {
    const jay = unit("jay", "player");
    const sora = unit("sora", "enemy");
    sora.energy = 5;
    cast("jay-basic", jay, [sora], [1]);
    expect(sora.energy).toBe(5);
    expect(jay.energy).toBe(0);
  });

  it("Shocking Grasp acertado: drena 1 e Jay ganha +3", () => {
    const jay = unit("jay", "player");
    const sora = unit("sora", "enemy");
    sora.energy = 5;
    cast("jay-basic", jay, [sora], [50]);
    expect(sora.energy).toBe(4);
    expect(jay.energy).toBe(3);
  });

  it("Reckless Attack desviada: sem RAGE e sem +1", () => {
    const alex = unit("alexandre", "player");
    cast("alexandre-basic", alex, [unit("jay", "enemy")], [1]);
    expect(alex.getResource("rage")).toBe(0);
    expect(alex.energy).toBe(0);
  });

  it("Berserker desviado: paga o custo e gasta toda a RAGE na ativação, sem dano", () => {
    const alex = unit("alexandre", "player");
    alex.energy = 3;
    alex.changeResource("rage", 4);
    const jay = unit("jay", "enemy");
    cast("alexandre-special", alex, [jay], [1]);
    expect(alex.energy).toBe(0);
    expect(alex.getResource("rage")).toBe(0);
    expect(jay.hp).toBe(65);
  });

  it("habilidades que não são Ataques não sorteiam e ganham normalmente (Stone Resistance +1)", () => {
    const kodiak = unit("kodiak", "player");
    kodiak.energy = 3;
    cast("kodiak-special", kodiak, [kodiak]);
    expect(kodiak.energy).toBe(1); // 3 − 3 + 1
    expect(kodiak.armor).toBeCloseTo(0.19); // 15% + 4%
  });

  it("Hunter's Mark não é Ataque: marca um alvo com Evasion 99 sem sortear", () => {
    const cass = unit("cass", "player");
    cass.energy = 4;
    const target = unit("jay", "enemy", { evasion: 99 });
    const events = cast("cass-special", cass, [target]);
    expect(eventsOfType(events, "statusApplied")).toHaveLength(1);
  });

  it("Hunter's Mark + BS da Cass desviada: sem dano e sem roubo de vida", () => {
    const cass = unit("cass", "player");
    cass.hp = 50;
    const target = unit("jay", "enemy");
    target.statuses.push({
      definition: content.statuses.get("hunters-mark"),
      sourceId: cass.instanceId,
      remaining: 2,
      intensity: 1,
      appliedRound: 1,
    });
    const events = cast("cass-basic", cass, [target], [1]);
    expect(eventsOfType(events, "heal")).toHaveLength(0);
    expect(cass.hp).toBe(50);
  });

  const custom = (effects: unknown[]): SkillDefinition => ({
    id: "custom",
    name: "Custom",
    description: "",
    category: "BS",
    targetType: "SingleEnemy",
    energyCost: 0,
    energyGain: 1,
    cooldown: 0,
    executor: "effects",
    parameters: { effects },
  });

  it("golpe não desviável (undodgeable): acerta Evasion 99 sem sortear e nunca dá Parry", () => {
    const user = unit("sora", "player");
    const target = unit("jay", "enemy", { evasion: 99 });
    const events = cast(
      custom([
        { type: "damage", powerMultiplier: 1, hits: 3, undodgeable: true },
      ]),
      user,
      [target],
    );
    expect(outcomes(events)).toEqual(["hit", "hit", "hit"]);
  });

  it("requiresHit: false declara a exceção: o efeito vale mesmo se o Ataque errar", () => {
    const alex = unit("alexandre", "player");
    const skill = custom([
      { type: "damage", powerMultiplier: 1 },
      {
        type: "gainResource",
        on: "self",
        resource: "rage",
        amount: 1,
        requiresHit: false,
      },
    ]);
    cast(skill, alex, [unit("jay", "enemy")], [1]);
    expect(alex.getResource("rage")).toBe(1);
  });
});

describe("Esquiva: Energy por foco", () => {
  it("Ataques desviados não contam como ser acertado", () => {
    // e-a tem Evasion 99: com esta semente, os dois Ataques são desviados (ou viram Parry).
    const c = contentWith([
      ...teamOf3("p"),
      fixture("slippery", { evasion: 99 }),
      fixture("e-b"),
      fixture("e-c"),
    ]);
    const b = makeBattle(["p-a", "p-b", "p-c"], ["slippery", "e-b", "e-c"], c);
    const events = playRound(b, [
      ["player:p-a", "test-basic", "enemy:slippery"],
      ["player:p-b", "test-basic", "enemy:slippery"],
    ]);
    expect(eventsOfType(events, "damage").every((e) => e.total === 0)).toBe(
      true,
    );
    expect(
      eventsOfType(events, "energyChanged").filter((e) => e.reason === "focus"),
    ).toHaveLength(0);
  });
});

describe("Esquiva: validação das habilidades", () => {
  const withSkill = (skill: object) => {
    const raw = getDefaultRawGameData();
    return validateGameData({ ...raw, skills: [...raw.skills, skill] }).join(
      "\n",
    );
  };
  const skill = (effects: unknown[], targetType = "SingleEnemy") => ({
    id: "custom",
    name: "Custom",
    category: "SS",
    targetType,
    energyCost: 0,
    energyGain: 0,
    cooldown: 0,
    executor: "effects",
    parameters: { effects },
  });

  it("recusa undodgeable e requiresHit que não sejam booleanos", () => {
    expect(
      withSkill(
        skill([{ type: "damage", powerMultiplier: 1, undodgeable: "yes" }]),
      ),
    ).toMatch(/"undodgeable" must be a boolean/);
    expect(
      withSkill(
        skill([
          { type: "damage", powerMultiplier: 1 },
          { type: "modifyEnergy", amount: -1, requiresHit: 1 },
        ]),
      ),
    ).toMatch(/"requiresHit" must be a boolean/);
  });

  it("em um Ataque, efeito que exige acerto precisa vir depois do dano", () => {
    const before = skill([
      { type: "modifyEnergy", amount: -1 },
      { type: "damage", powerMultiplier: 1 },
    ]);
    expect(withSkill(before)).toMatch(
      /effect "modifyEnergy" requires a hit and must come after a "damage" effect/,
    );
    const exception = skill([
      { type: "modifyEnergy", amount: -1, requiresHit: false },
      { type: "damage", powerMultiplier: 1 },
    ]);
    expect(withSkill(exception)).toBe("");
  });

  it("habilidade sem dano não é Ataque e não tem ordem a cumprir (como a Hunter's Mark)", () => {
    expect(withSkill(skill([{ type: "modifyEnergy", amount: -1 }]))).toBe("");
  });
});
