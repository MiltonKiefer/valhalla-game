import { afterEach, describe, expect, it } from "vitest";
import { getDefaultRawGameData } from "@/features/gameData";
import { setLanguage } from "@/i18n";
import { contentDescription, type ContentKind } from "@/i18n/content";
import en from "@/i18n/locales/en.json";
import ptBR from "@/i18n/locales/pt-BR.json";
import type { BattleEvent, HitResult } from "@/shared/types";
import { fmt, formatEvent, type EventNames } from "@/ui/format";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return Object.assign(
      all,
      typeof value === "string" ? { [path]: value } : flatten(value, path),
    );
  }, {});

const placeholders = (text: string) =>
  (text.match(/\{\{\w+\}\}/g) ?? []).sort();
const numbers = (text: string) => (text.match(/\d+/g) ?? []).sort();

const { content, ...ptInterface } = ptBR;
const KINDS: ContentKind[] = ["characters", "skills", "statuses"];
const gameData = getDefaultRawGameData() as unknown as Record<
  ContentKind,
  { id: string; description: string }[]
>;
const translations = content as Record<
  ContentKind,
  Record<string, { description: string }>
>;

afterEach(() => setLanguage("en"));

describe("arquivos de tradução", () => {
  it("inglês e português têm as mesmas chaves", () => {
    expect(Object.keys(flatten(ptInterface)).sort()).toEqual(
      Object.keys(flatten(en)).sort(),
    );
  });

  it("cada texto usa as mesmas variáveis nos dois idiomas", () => {
    const pt = flatten(ptInterface);
    for (const [key, text] of Object.entries(flatten(en)))
      expect([key, placeholders(pt[key])]).toEqual([key, placeholders(text)]);
  });

  it.each(KINDS)("toda descrição de %s tem tradução, sem sobras", (kind) => {
    expect(Object.keys(translations[kind]).sort()).toEqual(
      gameData[kind].map((item) => item.id).sort(),
    );
  });

  it.each(KINDS)(
    "os números das descrições de %s são os mesmos do JSON",
    (kind) => {
      for (const { id, description } of gameData[kind]) {
        expect([id, numbers(translations[kind][id].description)]).toEqual([
          id,
          numbers(description),
        ]);
      }
    },
  );
});

describe("textos conforme o idioma", () => {
  const names: EventNames = {
    character: () => "Cass",
    skill: () => "Sharpshooting",
    status: () => "Stun",
  };
  const died: BattleEvent = {
    type: "actionCancelled",
    actorId: "player:cass",
    reason: "actorDied",
  };

  it("o registro repete o nome no lugar do pronome", () => {
    expect(formatEvent(died, names)).toBe(
      "Cass's action was cancelled: Cass was defeated.",
    );
    setLanguage("pt-BR");
    expect(formatEvent(died, names)).toBe(
      "A ação de Cass foi cancelada: Cass caiu.",
    );
  });

  const damage = (...hits: HitResult[]): BattleEvent => ({
    type: "damage",
    sourceId: "player:sora",
    targetId: "enemy:cass",
    skillId: "sora-basic",
    hits,
    total: hits.reduce((sum, hit) => sum + hit.damage, 0),
    hpAfter: 50,
  });
  const parry = (healed: number, energyGained: number): BattleEvent => ({
    type: "parry",
    characterId: "enemy:cass",
    sourceId: "player:sora",
    healed,
    energyGained,
    hpAfter: 50,
    energyAfter: 1,
  });
  const hit: HitResult = { outcome: "hit", damage: 5 };
  const dodged: HitResult = { outcome: "dodge", damage: 0 };
  const parried: HitResult = { outcome: "parry", damage: 0 };

  it("o registro mostra cada Acerto desviado e cada Parry no meio da sequência", () => {
    expect(formatEvent(damage(hit, dodged, parried, hit), names)).toBe(
      "Cass takes 10 damage (5 + dodge + Parry + 5).",
    );
    setLanguage("pt-BR");
    expect(formatEvent(damage(hit, dodged, parried, hit), names)).toBe(
      "Cass sofre 10 de dano (5 + esquiva + Parry + 5).",
    );
  });

  it("um Ataque sem nenhum Acerto é um desvio; um Parry sozinho fica só na linha dele", () => {
    expect(formatEvent(damage(dodged), names)).toBe("Cass dodged the attack.");
    expect(formatEvent(damage(dodged, parried), names)).toBe(
      "Cass dodged the attack.",
    );
    expect(formatEvent(damage(parried), names)).toBeNull();
  });

  it("a linha do Parry só cita o que foi ganho", () => {
    expect(formatEvent(parry(5, 1), names)).toBe(
      "Cass made a Parry! +5 HP, +1 Energy.",
    );
    expect(formatEvent(parry(0, 1), names)).toBe(
      "Cass made a Parry! +1 Energy.",
    );
    expect(formatEvent(parry(0, 0), names)).toBe("Cass made a Parry!");
  });

  it("a descrição vem do JSON em inglês e da tradução em português", () => {
    const [skill] = gameData.skills;
    expect(contentDescription("skills", skill.id, skill.description)).toBe(
      skill.description,
    );
    setLanguage("pt-BR");
    expect(contentDescription("skills", skill.id, skill.description)).toBe(
      translations.skills[skill.id].description,
    );
  });

  it("conteúdo sem tradução cai no texto em inglês", () => {
    setLanguage("pt-BR");
    expect(contentDescription("skills", "sem-traducao", "English text.")).toBe(
      "English text.",
    );
  });

  it("formata decimais conforme o idioma", () => {
    expect(fmt(17.84)).toBe("17.8");
    setLanguage("pt-BR");
    expect(fmt(17.84)).toBe("17,8");
  });
});
