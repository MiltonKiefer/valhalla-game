import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { playMusic } from '@/audio/sound';
import { BattleManager } from '@/features/battle';
import { GameDataError, loadDefaultGameContent, type GameContent } from '@/features/gameData';
import { BattleScreen } from '@/ui/screens/BattleScreen';
import { TeamSelectScreen } from '@/ui/screens/TeamSelectScreen';

type Screen = { name: 'select' } | { name: 'battle'; playerIds: string[]; enemyIds: string[]; match: number };

function useContent(): { content?: GameContent; error?: string } {
  return useMemo(() => {
    try {
      return { content: loadDefaultGameContent() };
    } catch (e) {
      return { error: e instanceof GameDataError ? e.message : String(e) };
    }
  }, []);
}

export function App() {
  const { t } = useTranslation();
  const { content, error } = useContent();
  const [screen, setScreen] = useState<Screen>({ name: 'select' });
  const [lastTeam, setLastTeam] = useState<string[]>([]);

  // Depende de `screen` inteiro: "Jogar de novo" religa a música que o fim da batalha parou.
  useEffect(() => { playMusic(screen.name === 'select' ? 'music-select' : 'music-battle'); }, [screen]);

  if (!content) {
    return (
      <main className="app">
        <h1 className="brand small">{t('app.invalidData')}</h1>
        <pre className="error">{error}</pre>
      </main>
    );
  }

  const startBattle = (playerIds: string[], match = 1) => {
    setLastTeam(playerIds);
    setScreen({ name: 'battle', playerIds, enemyIds: BattleManager.pickBotTeam(content), match });
  };

  if (screen.name === 'select') {
    return <TeamSelectScreen content={content} initialSelection={lastTeam} onStart={(ids) => startBattle(ids)} />;
  }
  return (
    <BattleScreen
      key={screen.match}
      content={content}
      playerIds={screen.playerIds}
      enemyIds={screen.enemyIds}
      onRematch={() => startBattle(screen.playerIds, screen.match + 1)}
      onChangeTeam={() => setScreen({ name: 'select' })}
    />
  );
}
