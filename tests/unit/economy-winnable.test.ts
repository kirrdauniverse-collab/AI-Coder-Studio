import { describe, expect, test } from 'bun:test';
import { GAME_TEMPLATES } from '../../src/lib/studio/game-templates';

interface EconomyState {
  money: number;
  stock: number;
  workers: number;
  level: number;
  day: number;
  demand: number;
  price: number;
  over: boolean;
  message: string;
}

interface EconomyApi {
  resetGame: () => void;
  produce: () => void;
  sell: () => void;
  hire: () => void;
  upgrade: () => void;
  nextDay: () => void;
  state: () => EconomyState;
}

function loadEconomy(randomValue: number): EconomyApi {
  const template = GAME_TEMPLATES.find((t) => t.id === 'gazdasag')!;
  const script = template.code.match(/<script>\n([\s\S]*?)\n<\/script>/)![1];
  const elements: Record<string, { textContent: string }> = {};
  const context = {
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    fillText: () => {},
  };
  const canvas = { width: 640, height: 360, getContext: () => context };
  const document = {
    getElementById: (id: string) => (id === 'c' ? canvas : (elements[id] ||= { textContent: '' })),
  };
  const math = {
    random: () => randomValue,
    floor: Math.floor,
    min: Math.min,
    max: Math.max,
    sin: Math.sin,
    hypot: Math.hypot,
  };
  const factory = new Function(
    'document',
    'requestAnimationFrame',
    'addEventListener',
    'Math',
    `${script}\nreturn {resetGame,produce,sell,hire,upgrade,nextDay,state:()=>({money,stock,workers,level,day,demand,price,over,message:document.getElementById('msg').textContent})};`,
  );
  return factory(document, () => {}, () => {}, math) as EconomyApi;
}

function playBest(api: EconomyApi): EconomyState {
  api.resetGame();
  for (let i = 0; i < 10 && !api.state().over; i++) {
    while (api.state().stock < api.state().demand && !api.state().over) api.produce();
    api.sell();
    api.nextDay();
  }
  return api.state();
}

function playWithoutSelling(api: EconomyApi): EconomyState {
  api.resetGame();
  for (let i = 0; i < 10 && !api.state().over; i++) api.nextDay();
  return api.state();
}

function playWithBadInvestments(api: EconomyApi): EconomyState {
  api.resetGame();
  for (let i = 0; i < 10 && !api.state().over; i++) {
    if (api.state().money >= 200) api.hire();
    if (api.state().money >= 300) api.upgrade();
    api.nextDay();
  }
  return api.state();
}

describe('gazdasági szimulátor megnyerhetősége', () => {
  test('a legjobb ésszerű játék a 3000-es célnál győzelmet ér el', () => {
    const state = playBest(loadEconomy(0.6));
    expect(state.money).toBe(3336);
    expect(state.over).toBe(true);
    expect(state.message).toContain('Győzelem');
  });

  test('a maximális piacon a korábban kiszámolt 4614 is elérhető', () => {
    const state = playBest(loadEconomy(0.99));
    expect(state.money).toBe(4614);
    expect(state.message).toContain('Győzelem');
  });

  test('eladás nélkül a rossz játék vereséget szenved', () => {
    const state = playWithoutSelling(loadEconomy(0.6));
    expect(state.money).toBe(800);
    expect(state.over).toBe(true);
    expect(state.message).toContain('Vereség');
  });

  test('rossz bérlési és fejlesztési döntések csődöt vagy vereséget okoznak', () => {
    const state = playWithBadInvestments(loadEconomy(0.6));
    expect(state.over).toBe(true);
    expect(state.money).toBeLessThan(3000);
    expect(state.message).toMatch(/Csőd|Vereség/);
  });
});
