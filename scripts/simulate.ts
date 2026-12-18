// Simulação de batalhas entre bots para estudar o balanceamento. Uso: npm run simulate -- --help
import { Battle } from "@/features/battle";
import { BotPlayer } from "@/features/bot";
import type { Character, CharacterConfig } from "@/features/characters";
import {
  createGameContent,
  getDefaultRawGameData,
  type GameContent,
  type RawGameData,
} from "@/features/gameData";
import { createTeam } from "@/features/teams";
import type { TeamId } from "@/shared/types";
import {
  createSeededRng,
  pickRandom,
  shuffle,
  type Rng,
} from "@/shared/utils/random";

type BotKind = "random" | "focus";
type SsMode = "asap" | "never";
type EvasionMode = "on" | "off";

interface Options {
  games: number;
  seed: number;
  bot: [BotKind, BotKind];
  ss: SsMode;
  evasion: EvasionMode[];
  pool: string[] | undefined;
  teams: "overlap" | "disjoint";
  maxRounds: number;
  sets: string[];
  matrix: boolean;
  json: boolean;
}

const HELP = `Simulação de batalhas 3x3 entre bots.

Uso: npm run simulate -- [opções]

  --games N        batalhas por modo (padrão 5000)
  --seed N         semente: a mesma semente repete os mesmos times e sorteios (padrão 1)
  --bot K          política dos dois lados: random (padrão, o bot do jogo) ou focus
                   (todos atacam o alvo marcado pela equipe ou o inimigo com menos HP)
  --bot-b K        política só do lado B (enemy); permite comparar random contra focus
  --ss M           asap (usa a SS assim que puder, padrão) ou never (só BS)
  --evasion M      on, off ou both (padrão both)
  --pool a,b,c     personagens sorteados (padrão: todos)
  --teams M        overlap: cada lado sorteia sozinho (padrão) · disjoint: sem repetir personagem entre os lados
  --max-rounds N   a batalha vira empate ao passar de N rodadas (padrão 50)
  --set id.caminho=valor
                   altera um dado só nesta simulação (repetível), sem editar o JSON.
                   Ex.: --set jonathan-gold.armor=0.06 --set jonathan-basic.parameters.powerMultiplier=0.4
  --matrix         mostra também o confronto de cada personagem contra cada outro
  --json           imprime o resultado em JSON
`;

function fail(message: string): never {
  console.error(`Erro: ${message}\n\nUse --help para ver as opções.`);
  process.exit(1);
}

// ------------------------------------------------------------------ argumentos

function parseArgs(argv: string[]): Options {
  const options: Options = {
    games: 5000,
    seed: 1,
    bot: ["random", "random"],
    ss: "asap",
    evasion: ["on", "off"],
    pool: undefined,
    teams: "overlap",
    maxRounds: 50,
    sets: [],
    matrix: false,
    json: false,
  };
  const flags = new Set(["matrix", "json", "help"]);
  const args = argv.filter((a) => a !== "--");
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith("--")) fail(`argumento inesperado "${arg}"`);
    const [rawKey, inline] = arg.slice(2).split(/=(.*)/s);
    const key = rawKey;
    if (flags.has(key)) {
      if (key === "help") {
        console.log(HELP);
        process.exit(0);
      }
      options[key as "matrix" | "json"] = true;
      continue;
    }
    const value = inline ?? args[++i];
    if (value === undefined) fail(`a opção --${key} precisa de um valor`);
    const int = (min: number) => {
      const n = Number(value);
      if (!Number.isInteger(n) || n < min)
        fail(`--${key} precisa ser um inteiro >= ${min}`);
      return n;
    };
    const oneOf = <T extends string>(allowed: readonly T[]): T => {
      if (!allowed.includes(value as T))
        fail(`--${key} aceita: ${allowed.join(", ")}`);
      return value as T;
    };
    switch (key) {
      case "games":
        options.games = int(1);
        break;
      case "seed":
        options.seed = int(0);
        break;
      case "max-rounds":
        options.maxRounds = int(1);
        break;
      case "bot": {
        const kind = oneOf(["random", "focus"] as const);
        options.bot = [kind, kind];
        break;
      }
      case "bot-b":
        options.bot[1] = oneOf(["random", "focus"] as const);
        break;
      case "ss":
        options.ss = oneOf(["asap", "never"] as const);
        break;
      case "evasion": {
        const mode = oneOf(["on", "off", "both"] as const);
        options.evasion = mode === "both" ? ["on", "off"] : [mode];
        break;
      }
      case "teams":
        options.teams = oneOf(["overlap", "disjoint"] as const);
        break;
      case "pool":
        options.pool = value.split(",").filter(Boolean);
        break;
      case "set":
        options.sets.push(value);
        break;
      default:
        fail(`opção desconhecida --${key}`);
    }
  }
  return options;
}

// -------------------------------------------------------------------- conteúdo

/** Aplica "id.caminho=valor" no dado bruto. O caminho precisa existir (evita erro de digitação). */
function applySet(raw: RawGameData, spec: string): void {
  const [path, valueText] = spec.split(/=(.*)/s);
  if (valueText === undefined || valueText === "")
    fail(`--set "${spec}" precisa estar no formato id.caminho=valor`);
  const [id, ...keys] = path.split(".");
  const matches = [raw.characters, raw.skills, raw.statuses]
    .flat()
    .filter((e) => (e as { id?: string }).id === id) as Record<
    string,
    unknown
  >[];
  if (matches.length !== 1)
    fail(`--set: id "${id}" ${matches.length === 0 ? "não existe" : "é ambíguo"}`);
  const entity = matches[0];
  // Atalho: para personagens, "armor" vale "stats.armor".
  if (
    "stats" in entity &&
    keys[0] in (entity.stats as object) &&
    !(keys[0] in entity)
  )
    keys.unshift("stats");
  let target = entity;
  for (const key of keys.slice(0, -1)) {
    if (typeof target[key] !== "object" || target[key] === null)
      fail(`--set: o caminho "${path}" não existe`);
    target = target[key] as Record<string, unknown>;
  }
  const last = keys[keys.length - 1];
  if (!last || !(last in target)) fail(`--set: o caminho "${path}" não existe`);
  const number = Number(valueText);
  target[last] = valueText.trim() !== "" && !Number.isNaN(number) ? number : valueText;
}

function buildContent(options: Options, evasion: EvasionMode): GameContent {
  const raw = structuredClone(getDefaultRawGameData());
  for (const spec of options.sets) applySet(raw, spec);
  if (evasion === "off") {
    for (const c of raw.characters as CharacterConfig[]) c.stats.evasion = 0;
  }
  return createGameContent(raw);
}

// ------------------------------------------------------------------------- bots

const MARK_STATUS = "hunters-mark";

/** Estratégia "focus": a equipe inteira ataca o mesmo alvo, para dar chance a quem depende de foco (ex.: Cass). */
class FocusBot {
  constructor(
    private readonly rng: Rng,
    private readonly ss: SsMode,
  ) {}

  planTeam(battle: Battle, teamId: TeamId): void {
    const enemies = battle.teams[teamId === "player" ? "enemy" : "player"]
      .aliveMembers;
    if (enemies.length === 0) return;
    const marked = enemies.find((e) => this.isMarkedBy(battle, e, teamId));
    const focus =
      marked ?? [...enemies].sort((a, b) => a.hp - b.hp)[0];
    for (const actor of battle.getPendingActors(teamId))
      this.planActor(battle, actor, focus);
  }

  private isMarkedBy(battle: Battle, target: Character, teamId: TeamId) {
    return target.statuses.some(
      (s) =>
        s.definition.id === MARK_STATUS &&
        battle.getCharacter(s.sourceId)?.teamId === teamId,
    );
  }

  private planActor(battle: Battle, actor: Character, focus: Character): void {
    const skills = battle.getSkillsOf(actor);
    let skill =
      this.ss === "asap"
        ? skills.find((s) => s.category === "SS" && s.canUse(actor).usable)
        : undefined;
    // Remarcar o alvo que já está marcado só gasta Energy: ela usa a BS.
    if (skill && skill.id === "cass-special" && this.isMarkedBy(battle, focus, actor.teamId))
      skill = undefined;
    skill ??= skills.find((s) => s.category === "BS");
    if (!skill) return;
    let targetId: string | undefined;
    if (skill.requiresTargetSelection) {
      const valid = battle.getValidTargets(actor.instanceId, skill.id);
      if (valid.length === 0) return;
      targetId = (
        valid.find((t) => t.instanceId === focus.instanceId) ??
        pickRandom(this.rng, valid)
      ).instanceId;
    }
    battle.planAction(actor.instanceId, skill.id, targetId);
  }
}

/** O bot do jogo, mas sem SS quando `--ss never`. */
class NoSpecialBot {
  constructor(private readonly rng: Rng) {}

  planTeam(battle: Battle, teamId: TeamId): void {
    for (const actor of battle.getPendingActors(teamId)) {
      const skill = battle.getSkillsOf(actor).find((s) => s.category === "BS");
      if (!skill) continue;
      let targetId: string | undefined;
      if (skill.requiresTargetSelection) {
        const valid = battle.getValidTargets(actor.instanceId, skill.id);
        if (valid.length === 0) continue;
        targetId = pickRandom(this.rng, valid).instanceId;
      }
      battle.planAction(actor.instanceId, skill.id, targetId);
    }
  }
}

interface Planner {
  planTeam(battle: Battle, teamId: TeamId): void;
}

function makePlanner(kind: BotKind, ss: SsMode, rng: Rng): Planner {
  if (kind === "focus") return new FocusBot(rng, ss);
  return ss === "asap" ? new BotPlayer(rng) : new NoSpecialBot(rng);
}

// -------------------------------------------------------------------- simulação

interface CharStats {
  games: number;
  wins: number;
  firstSsRoundSum: number;
  firstSsCount: number;
}

interface Report {
  evasion: EvasionMode;
  games: number;
  draws: number;
  winsA: number;
  winsB: number;
  roundsSum: number;
  chars: Map<string, CharStats>;
  /** vs.get("a>b") = vitórias de a contra b; vs.get("a|b") = partidas entre os dois. */
  vs: Map<string, number>;
}

function runMode(options: Options, evasion: EvasionMode): Report {
  const content = buildContent(options, evasion);
  const pool = options.pool ?? content.characters.list().map((c) => c.id);
  for (const id of pool)
    if (!content.characters.has(id)) fail(`personagem desconhecido "${id}"`);
  if (pool.length < 3) fail("o pool precisa ter pelo menos 3 personagens");
  if (options.teams === "disjoint" && pool.length < 6)
    fail("--teams disjoint precisa de pelo menos 6 personagens no pool");

  const report: Report = {
    evasion,
    games: options.games,
    draws: 0,
    winsA: 0,
    winsB: 0,
    roundsSum: 0,
    chars: new Map(pool.map((id) => [id, { games: 0, wins: 0, firstSsRoundSum: 0, firstSsCount: 0 }])),
    vs: new Map(),
  };
  const bump = (key: string) => report.vs.set(key, (report.vs.get(key) ?? 0) + 1);
  // A mesma semente gera os mesmos times e sorteios com e sem Evasion.
  const master = createSeededRng(options.seed);
  const getConfig = (id: string) => content.characters.get(id);

  for (let game = 0; game < options.games; game++) {
    const teamA =
      options.teams === "disjoint"
        ? shuffle(master, pool)
        : shuffle(master, pool).slice(0, 3);
    const teamB =
      options.teams === "disjoint" ? teamA.slice(3, 6) : shuffle(master, pool).slice(0, 3);
    const idsA = teamA.slice(0, 3);
    const battleSeed = Math.floor(master.next() * 2 ** 31);
    const battle = new Battle(
      {
        player: createTeam("player", idsA, getConfig),
        enemy: createTeam("enemy", teamB, getConfig),
      },
      content,
      createSeededRng(battleSeed),
    );
    const planners: Record<TeamId, Planner> = {
      player: makePlanner(options.bot[0], options.ss, createSeededRng(battleSeed + 1)),
      enemy: makePlanner(options.bot[1], options.ss, createSeededRng(battleSeed + 2)),
    };

    const firstSs = new Map<string, number>();
    let round = 0;
    while (!battle.isFinished && round < options.maxRounds) {
      const events = battle.startRound();
      round = battle.round;
      planners.player.planTeam(battle, "player");
      planners.enemy.planTeam(battle, "enemy");
      for (const e of [...events, ...battle.resolveRound()]) {
        if (e.type !== "skillUsed" || firstSs.has(e.actorId)) continue;
        if (content.skills.get(e.skillId).category === "SS")
          firstSs.set(e.actorId, round);
      }
    }

    report.roundsSum += round;
    if (!battle.winner) report.draws++;
    else if (battle.winner === "player") report.winsA++;
    else report.winsB++;

    for (const c of battle.characters) {
      const stats = report.chars.get(c.definitionId)!;
      stats.games++;
      if (battle.winner === c.teamId) stats.wins++;
      const ssRound = firstSs.get(c.instanceId);
      if (ssRound !== undefined) {
        stats.firstSsRoundSum += ssRound;
        stats.firstSsCount++;
      }
    }
    if (battle.winner) {
      const winners = battle.winner === "player" ? idsA : teamB;
      const losers = battle.winner === "player" ? teamB : idsA;
      for (const w of winners)
        for (const l of losers) if (w !== l) bump(`${w}>${l}`);
    }
    for (const a of idsA)
      for (const b of teamB) if (a !== b) {
        bump(`${a}|${b}`);
        bump(`${b}|${a}`);
      }
  }
  return report;
}

// ---------------------------------------------------------------------- saída

const pct = (n: number, d: number) => (d === 0 ? "-" : `${((100 * n) / d).toFixed(1)}%`);
const margin = (n: number, d: number) =>
  d === 0 ? "" : ` ±${(196 * Math.sqrt(((n / d) * (1 - n / d)) / d)).toFixed(1)}`;

function printTable(rows: string[][]): void {
  const widths = rows[0].map((_, col) => Math.max(...rows.map((r) => r[col].length)));
  rows.forEach((row, i) => {
    console.log(row.map((cell, col) => (col === 0 ? cell.padEnd(widths[col]) : cell.padStart(widths[col]))).join("  "));
    if (i === 0) console.log(widths.map((w) => "-".repeat(w)).join("  "));
  });
}

function printReport(report: Report, options: Options): void {
  const decided = report.games - report.draws;
  console.log(`\n=== Evasion ${report.evasion === "on" ? "ligada" : "desligada"} ===`);
  console.log(
    `Batalhas: ${report.games} · rodadas médias: ${(report.roundsSum / report.games).toFixed(1)} · empates: ${report.draws}`,
  );
  console.log(
    `Vitórias do lado A (player): ${pct(report.winsA, decided)} · lado B (enemy): ${pct(report.winsB, decided)}\n`,
  );
  const rows = [["Personagem", "Partidas", "Vitórias", "1ª SS (rodada média)"]];
  const sorted = [...report.chars.entries()].sort(
    (a, b) => b[1].wins / (b[1].games || 1) - a[1].wins / (a[1].games || 1),
  );
  for (const [id, s] of sorted)
    rows.push([
      id,
      String(s.games),
      pct(s.wins, s.games) + margin(s.wins, s.games),
      s.firstSsCount ? (s.firstSsRoundSum / s.firstSsCount).toFixed(1) : "-",
    ]);
  printTable(rows);
  if (!options.matrix) return;
  const ids = sorted.map(([id]) => id);
  console.log("\nConfronto direto (vitória da linha contra a coluna):");
  const matrix = [["", ...ids.map((id) => id.slice(0, 9))]];
  for (const a of ids)
    matrix.push([
      a,
      ...ids.map((b) =>
        a === b ? "-" : pct(report.vs.get(`${a}>${b}`) ?? 0, report.vs.get(`${a}|${b}`) ?? 0),
      ),
    ]);
  printTable(matrix);
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));
  const reports = options.evasion.map((mode) => runMode(options, mode));
  if (options.json) {
    const plain = reports.map((r) => ({
      ...r,
      chars: Object.fromEntries(r.chars),
      vs: Object.fromEntries(r.vs),
    }));
    console.log(JSON.stringify({ options, reports: plain }, null, 2));
    return;
  }
  console.log(
    `Simulação: ${options.games} batalhas · semente ${options.seed} · bot A=${options.bot[0]} B=${options.bot[1]} · SS ${options.ss} · times ${options.teams}` +
      (options.sets.length ? `\nAlterações: ${options.sets.join(", ")}` : ""),
  );
  for (const report of reports) printReport(report, options);
  console.log("\nA margem (±) é o intervalo de confiança de 95%: diferenças menores que ela são ruído.");
}

main();
