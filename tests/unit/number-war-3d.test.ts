import { describe, expect, test } from 'bun:test';
import { GAME_TEMPLATES } from '../../src/lib/studio/game-templates';

interface OpponentState {
  x: number;
  z: number;
  n: number;
  alive: boolean;
}

interface GameState {
  px: number;
  pz: number;
  dir: number;
  timeLeft: number;
  over: boolean;
  won: boolean;
  identified: number;
  playerNumber: number;
  aiTimer: number;
  opponents: OpponentState[];
}

interface GameApi {
  resetGame: () => void;
  submitGuess: () => void;
  movePlayer: (forward: number, strafe: number) => void;
  turnPlayer: (direction: number) => void;
  state: () => GameState;
  message: () => string;
  setView: (x: number, z: number, direction: number) => void;
  setGuess: (value: string) => void;
  advance: (seconds: number) => void;
}

interface MockElement {
  textContent: string;
  value: string;
  focus: () => void;
}

function loadGame(): GameApi {
  const template = GAME_TEMPLATES.find((t) => t.id === 'szamharc-3d')!;
  const script = template.code.match(/<script>\n([\s\S]*?)\n<\/script>/)![1];
  const elements: Record<string, MockElement> = {};
  const canvas = {
    width: 640,
    height: 360,
    getContext: () => null,
    addEventListener: () => {},
  };
  const document = {
    getElementById: (id: string): unknown => {
      if (id === 'c') return canvas;
      return (elements[id] ||= { textContent: '', value: '', focus: () => {} });
    },
    createElement: () => {
      throw new Error('A WebGL mock nem rajzol textúrát.');
    },
  };
  const factory = new Function(
    'document',
    'requestAnimationFrame',
    'addEventListener',
    `${script}\nreturn {
      resetGame,submitGuess,movePlayer,turnPlayer,
      state:()=>({px,pz,dir,timeLeft,over,won,identified,playerNumber,aiTimer,opponents:opponents.map(o=>({x:o.x,z:o.z,n:o.n,alive:o.alive}))}),
      message:()=>document.getElementById('msg').textContent,
      setView:(x,z,a)=>{px=x;pz=z;dir=a},
      setGuess:(v)=>{document.getElementById('guess').value=v},
      advance:(dt)=>tickGame(dt)
    };`,
  );
  return factory(document, () => {}, () => {}) as GameApi;
}

describe('Számháború 3D bújócska', () => {
  test('a látott sapkák helyes számainak begépelése győzelmet ad', () => {
    const api = loadGame();
    api.resetGame();
    const initial = api.state();
    expect(initial.opponents).toHaveLength(4);
    for (const opponent of initial.opponents) {
      api.setView(opponent.x, opponent.z, 0);
      api.setGuess(String(opponent.n));
      api.submitGuess();
    }
    const final = api.state();
    expect(final.identified).toBe(4);
    expect(final.over).toBe(true);
    expect(final.won).toBe(true);
    expect(api.message()).toContain('Győzelem');
  });

  test('a rossz szám időveszteséget okoz, de nem ejti ki az ellenfelet', () => {
    const api = loadGame();
    api.resetGame();
    const opponent = api.state().opponents[0];
    api.setView(opponent.x, opponent.z, 0);
    const before = api.state().timeLeft;
    api.setGuess(String(opponent.n === 3 ? 4 : 3));
    api.submitGuess();
    const final = api.state();
    expect(final.timeLeft).toBe(before - 5);
    expect(final.opponents[0].alive).toBe(true);
    expect(final.over).toBe(false);
    expect(api.message()).toContain('Rossz szám');
  });

  test('a nem látott sapka számának begépelése nem ér semmit', () => {
    const api = loadGame();
    api.resetGame();
    const opponent = api.state().opponents[0];
    api.setView(opponent.x, opponent.z - 1, Math.PI);
    const before = api.state().timeLeft;
    api.setGuess(String(opponent.n));
    api.submitGuess();
    const final = api.state();
    expect(final.timeLeft).toBe(before - 5);
    expect(final.opponents[0].alive).toBe(true);
    expect(final.identified).toBe(0);
  });

  test('ha az ellenfél hosszan látja a játékost, ő gépelhet előbb', () => {
    const api = loadGame();
    api.resetGame();
    const opponent = api.state().opponents[0];
    api.setView(opponent.x, opponent.z, 0);
    api.advance(9);
    const final = api.state();
    expect(final.over).toBe(true);
    expect(final.won).toBe(false);
    expect(api.message()).toContain('Vereség');
  });

  test('a futás és a fordulás megváltoztatja a első nézet pozícióját', () => {
    const api = loadGame();
    api.resetGame();
    const before = api.state();
    api.movePlayer(1, 0);
    api.turnPlayer(1);
    const after = api.state();
    expect(after.pz).toBeGreaterThan(before.pz);
    expect(after.dir).toBeGreaterThan(before.dir);
  });
});
