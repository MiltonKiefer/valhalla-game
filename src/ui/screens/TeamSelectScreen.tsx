import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { playSound } from "@/audio/sound";
import { TEAM_SIZE } from "@/shared/constants";
import type { GameContent } from "@/features/gameData";
import { contentDescription } from "@/i18n/content";
import { ClassBadge } from "../components/ClassBadge";
import { LanguageToggle } from "../components/LanguageToggle";
import { Portrait } from "../components/Portrait";
import { SoundToggle } from "../components/SoundToggle";
import { fmt, percent } from "../format";

interface Props {
  content: GameContent;
  initialSelection?: string[];
  onStart(playerIds: string[]): void;
}

export function TeamSelectScreen({
  content,
  initialSelection = [],
  onStart,
}: Props) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string[]>(initialSelection);
  const characters = content.characters.list();
  const byId = new Map(characters.map((c) => [c.id, c]));
  const [focusedId, setFocusedId] = useState<string>(
    initialSelection[0] ?? characters[0]?.id,
  );
  const focused = byId.get(focusedId) ?? characters[0];

  // Escala das barras de atributos: o maior valor do elenco preenche a barra.
  const maxStat = useMemo(() => {
    const all = characters.map((c) => c.stats);
    return {
      hp: Math.max(...all.map((s) => s.hp)),
      energy: Math.max(...all.map((s) => s.energy)),
      power: Math.max(...all.map((s) => s.power)),
      armor: Math.max(...all.map((s) => s.armor)),
      speed: Math.max(...all.map((s) => s.speed.max)),
      evasion: Math.max(...all.map((s) => s.evasion)),
    };
  }, [characters]);

  const toggle = (id: string) => {
    // O som fica fora do `setSelected`: o StrictMode executa o atualizador duas vezes.
    if (selected.includes(id)) playSound("select-remove");
    else if (selected.length < TEAM_SIZE)
      playSound([`select-${id}`, "select-add"]);
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < TEAM_SIZE
          ? [...prev, id]
          : prev,
    );
  };

  const [bs, ss] = focused.skills.map((id) => content.skills.get(id));
  const focusedIndex = selected.indexOf(focused.id);
  const stats = [
    {
      label: t("stat.hp"),
      value: String(focused.stats.hp),
      ratio: focused.stats.hp / maxStat.hp,
    },
    {
      label: t("stat.energy"),
      value: String(focused.stats.energy),
      ratio: focused.stats.energy / maxStat.energy,
    },
    {
      label: t("stat.power"),
      value: String(focused.stats.power),
      ratio: focused.stats.power / maxStat.power,
    },
    {
      label: t("stat.armor"),
      value: percent(focused.stats.armor),
      ratio: maxStat.armor > 0 ? focused.stats.armor / maxStat.armor : 0,
    },
    {
      label: t("stat.speed"),
      value: `${fmt(focused.stats.speed.min)}–${fmt(focused.stats.speed.max)}`,
      ratio: focused.stats.speed.max / maxStat.speed,
    },
    {
      label: t("stat.evasion"),
      value: `${focused.stats.evasion}%`,
      ratio: maxStat.evasion > 0 ? focused.stats.evasion / maxStat.evasion : 0,
    },
  ];

  return (
    <main className="app select">
      <header className="select-top">
        <h1 className="brand">Valhalla</h1>
        <p>{t("select.intro", { size: TEAM_SIZE })}</p>
        <div className="select-options">
          <LanguageToggle />
          <SoundToggle />
        </div>
      </header>

      <div className="select-grid">
        <ul className="roster" aria-label={t("select.roster")}>
          {characters.map((c) => {
            const index = selected.indexOf(c.id);
            const isSelected = index >= 0;
            const full = !isSelected && selected.length >= TEAM_SIZE;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  className={`tile class-edge-${c.class} ${isSelected ? "is-selected" : ""} ${focused.id === c.id ? "is-focused" : ""} ${full ? "is-full" : ""}`}
                  aria-pressed={isSelected}
                  data-sfx="none"
                  aria-describedby="detail-panel"
                  onMouseEnter={() => setFocusedId(c.id)}
                  onFocus={() => setFocusedId(c.id)}
                  onClick={() => {
                    setFocusedId(c.id);
                    if (full) playSound("ui-error");
                    else toggle(c.id);
                  }}
                >
                  <Portrait
                    definitionId={c.id}
                    name={c.name}
                    characterClass={c.class}
                    className="tile-face"
                  />
                  <span className="tile-plate">
                    <span className="tile-name">{c.name}</span>
                    <ClassBadge characterClass={c.class} />
                  </span>
                  {isSelected && (
                    <span
                      className="tile-pos"
                      aria-label={t("select.position", { position: index + 1 })}
                    >
                      {index + 1}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <article
          id="detail-panel"
          className={`detail class-edge-${focused.class}`}
          aria-live="polite"
        >
          <Portrait
            definitionId={focused.id}
            name={focused.name}
            characterClass={focused.class}
            className="detail-face"
          />
          <div className="detail-body">
            <header className="detail-head">
              <h2 className="detail-name">{focused.name}</h2>
              <span className="detail-tags">
                <ClassBadge characterClass={focused.class} />
                <span className="complexity">
                  {t(`complexity.${focused.complexity}`)}
                </span>
              </span>
            </header>
            <p className="detail-desc">
              {contentDescription(
                "characters",
                focused.id,
                focused.description,
              )}
            </p>
            <dl className="stat-bars">
              {stats.map((s) => (
                <div key={s.label} className="stat-bar">
                  <dt>{s.label}</dt>
                  <dd>
                    <span className="stat-track">
                      <span
                        className="stat-fill"
                        style={{ width: `${Math.min(1, s.ratio) * 100}%` }}
                      />
                    </span>
                    <b>{s.value}</b>
                  </dd>
                </div>
              ))}
            </dl>
            {[bs, ss].filter(Boolean).map((skill) => (
              <section
                key={skill.id}
                className={`detail-skill cat-${skill.category}`}
              >
                <h3>
                  <span className="skill-cat">{skill.category}</span>
                  {skill.name}
                </h3>
                <p>
                  {contentDescription(
                    "skills",
                    skill.id,
                    skill.definition.description,
                  )}
                </p>
              </section>
            ))}
            <button
              type="button"
              data-sfx="none"
              className={`btn ${focusedIndex >= 0 ? "" : "primary"}`}
              disabled={focusedIndex < 0 && selected.length >= TEAM_SIZE}
              onClick={() => toggle(focused.id)}
            >
              {focusedIndex >= 0
                ? t("select.removeFromPosition", { position: focusedIndex + 1 })
                : selected.length >= TEAM_SIZE
                  ? t("select.teamFull")
                  : t("select.pick", { name: focused.name })}
            </button>
          </div>
        </article>
      </div>

      <footer className="team-bar">
        <ol className="team-slots" aria-label={t("common.yourTeam")}>
          {Array.from({ length: TEAM_SIZE }, (_, i) => {
            const c = byId.get(selected[i]);
            return (
              <li key={i} className={c ? `filled class-edge-${c.class}` : ""}>
                <span className="slot-pos">{i + 1}</span>
                {c ? (
                  <>
                    <Portrait
                      definitionId={c.id}
                      name={c.name}
                      characterClass={c.class}
                      className="slot-face"
                    />
                    <span className="slot-name">{c.name}</span>
                  </>
                ) : (
                  <span className="slot-empty">{t("select.emptySlot")}</span>
                )}
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="btn primary big"
          data-sfx="battle-start"
          disabled={selected.length !== TEAM_SIZE}
          onClick={() => onStart(selected)}
        >
          {t("select.start")}
        </button>
      </footer>
    </main>
  );
}
