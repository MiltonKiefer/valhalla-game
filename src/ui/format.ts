import type { UnusableReason } from "@/features/skills";
import { currentLanguage, t } from "@/i18n";
import type { BattleEvent } from "@/shared/types";

/** Valores decimais (Speed). Dano, HP e Energy já chegam inteiros do Game Core. */
export const fmt = (value: number): string =>
  new Intl.NumberFormat(currentLanguage(), { maximumFractionDigits: 1 }).format(
    value,
  );
export const percent = (fraction: number): string =>
  `${Math.round(fraction * 100)}%`;

// Função, e não constante: o texto é lido a cada uso, já no idioma escolhido.
export const unusableLabel = (reason: UnusableReason): string =>
  t(`unusable.${reason}`);

export interface EventNames {
  character(id: string): string;
  skill(id: string): string;
  status(id: string): string;
}

/** Texto do log para um evento, ou null quando o evento só interessa à animação. */
export function formatEvent(
  event: BattleEvent,
  names: EventNames,
): string | null {
  switch (event.type) {
    case "roundStarted":
      return t("log.roundStarted", {
        round: event.round,
        order: event.order
          .map((o) => names.character(o.characterId))
          .join(", "),
      });
    case "turnSkipped":
      return t(
        event.reason === "stunned"
          ? "log.skippedStunned"
          : "log.skippedNoAction",
        { name: names.character(event.actorId) },
      );
    case "actionCancelled": {
      const name = names.character(event.actorId);
      if (event.reason === "actorDied")
        return t("log.cancelledActorDied", { name });
      if (event.reason === "targetInvalid")
        return t("log.cancelledTargetInvalid", { name });
      return t("log.cancelledSkillUnavailable", { name });
    }
    case "skillUsed":
      return t("log.skillUsed", {
        name: names.character(event.actorId),
        skill: names.skill(event.skillId),
      });
    case "damage": {
      const values = {
        name: names.character(event.targetId),
        total: event.total,
      };
      const single = event.hits.length === 1;
      if (event.hits.every((hit) => hit.outcome !== "hit")) {
        // Um único Parry já é contado pela linha do evento `parry`.
        return single && event.hits[0].outcome === "parry"
          ? null
          : t("log.dodged", values);
      }
      if (single) return t("log.damage", values);
      const hits = event.hits.map((hit) =>
        hit.outcome === "hit" ? String(hit.damage) : t(`log.${hit.outcome}Hit`),
      );
      return t("log.damageHits", { ...values, hits: hits.join(" + ") });
    }
    case "parry": {
      const name = names.character(event.characterId);
      const reward = [
        event.healed > 0 && t("field.hpChange", { delta: `+${event.healed}` }),
        event.energyGained > 0 &&
          t("field.energyChange", { delta: `+${event.energyGained}` }),
      ]
        .filter(Boolean)
        .join(", ");
      return reward
        ? t("log.parryReward", { name, reward })
        : t("log.parry", { name });
    }
    case "heal":
      return t("log.heal", {
        name: names.character(event.targetId),
        amount: event.amount,
      });
    case "energyChanged":
      return event.reason === "focus"
        ? t("log.focusEnergy", {
            name: names.character(event.characterId),
            amount: event.delta,
          })
        : null;
    case "statusApplied":
      return t("log.statusApplied", {
        name: names.character(event.targetId),
        status: names.status(event.statusId),
      });
    case "statusExpired":
      return t("log.statusExpired", {
        status: names.status(event.statusId),
        name: names.character(event.characterId),
      });
    case "characterDied":
      return t("log.died", { name: names.character(event.characterId) });
    case "battleEnded":
      return t(event.winner === "player" ? "log.victory" : "log.defeat");
    default:
      return null;
  }
}
