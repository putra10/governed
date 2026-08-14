import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';

// sfx.js keeps its edge-detection state at module scope, so each test imports a
// fresh copy rather than reaching into the module to reset it.
let played;
let store;

async function fresh({ sound = true } = {}) {
  store = { governed_settings: JSON.stringify({ sound }) };
  vi.resetModules();
  return import('../src/utils/sfx.js');
}

beforeEach(() => {
  played = [];
  globalThis.localStorage = {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => { store[k] = v; },
  };
  globalThis.Audio = class {
    constructor(src) { this.src = src; this.loop = false; this.currentTime = 0; }
    play() { played.push(this.src.replace('./sfx/', '')); return Promise.resolve(); }
    pause() { played.push('STOP ' + this.src.replace('./sfx/', '')); }
    cloneNode() {
      const src = this.src;
      return { volume: 0, play: () => { played.push(src.replace('./sfx/', '')); return Promise.resolve(); } };
    }
  };
});

const S = (o = {}) => ({ personalFunds: 0, pendingNewspaper: null, viewingScandal: false, ...o });

describe('sfx.observe', () => {
  it('stays silent on the first render, with no prior funds to compare against', async () => {
    const { observe } = await fresh();
    observe(S({ personalFunds: 5000 }), 'dispatch');
    expect(played).toEqual([]);
  });

  it('plays coins when funds rise on the same screen', async () => {
    const { observe } = await fresh();
    observe(S({ personalFunds: 100 }), 'dispatch');
    observe(S({ personalFunds: 400 }), 'dispatch');
    expect(played).toEqual(['coins.mp3']);
  });

  it('does not play coins when funds fall', async () => {
    const { observe } = await fresh();
    observe(S({ personalFunds: 400 }), 'dispatch');
    observe(S({ personalFunds: 100 }), 'dispatch');
    expect(played).toEqual([]);
  });

  it('does not mistake a screen change for money changing hands', async () => {
    const { observe } = await fresh();
    observe(S({ personalFunds: 0 }), 'menu');
    observe(S({ personalFunds: 9000 }), 'intro'); // new game funds the wallet
    expect(played).toEqual([]);
  });

  it('plays the paper and the shutter on the rising edge only', async () => {
    const { observe } = await fresh();
    observe(S(), 'dispatch');
    observe(S({ pendingNewspaper: { headline: 'x' }, viewingScandal: true }), 'dispatch');
    observe(S({ pendingNewspaper: { headline: 'x' }, viewingScandal: true }), 'dispatch');
    expect(played).toEqual(['newspaper.mp3', 'camera.mp3']);
  });

  it('rings the carriage bell once on entering the report', async () => {
    const { observe } = await fresh();
    observe(S(), 'dispatch');
    observe(S(), 'report');
    observe(S(), 'report');
    expect(played).toEqual(['bell.mp3']);
  });

  it('brings the crowd out for a scandal edition, but not a calm one', async () => {
    vi.useFakeTimers();
    const { observe } = await fresh();
    observe(S(), 'dispatch');
    observe(S({ pendingNewspaper: { edition: 'calm' } }), 'dispatch');
    vi.runAllTimers();
    expect(played).toEqual(['newspaper.mp3']);

    observe(S(), 'dispatch'); // paper dismissed
    observe(S({ pendingNewspaper: { edition: 'scandal' } }), 'dispatch');
    vi.runAllTimers();
    expect(played).toEqual(['newspaper.mp3', 'newspaper.mp3', 'crowd.mp3']);
    vi.useRealTimers();
  });

  it('plays a chat tone for a reply, but not for logs appended outside the messenger', async () => {
    vi.useFakeTimers();
    const { observe } = await fresh();
    const advisors = [{ _msgLog: [{}, {}] }];

    observe({ ...S(), advisors }, 'messenger');
    advisors[0]._msgLog.push({}); // advisor replies while you are in the chat
    observe({ ...S(), advisors }, 'messenger');
    vi.runAllTimers();
    expect(played).toEqual(['message.mp3']);

    // A decision on the dispatch screen also appends to an advisor's log.
    advisors[0]._msgLog.push({});
    observe({ ...S(), advisors }, 'dispatch');
    vi.runAllTimers();
    expect(played).toEqual(['message.mp3']);
    vi.useRealTimers();
  });
});

describe('sfx.loop', () => {
  it('shares one sound across concurrent lines and stops on the last release', async () => {
    const { loop } = await fresh();
    const stopA = loop('typing');
    const stopB = loop('typing');
    expect(played).toEqual(['typing.mp3']); // started once, not twice

    stopA();
    expect(played).toEqual(['typing.mp3']); // B still typing
    stopB();
    expect(played).toEqual(['typing.mp3', 'STOP typing.mp3']);
  });

  it('ignores a second stop from the same caller', async () => {
    const { loop } = await fresh();
    const stop = loop('typing');
    const stop2 = loop('typing');
    stop();
    stop(); // typeText calls stop from both the done and skip paths
    expect(played).toEqual(['typing.mp3']); // stop2 still holds it open
    stop2();
    expect(played).toEqual(['typing.mp3', 'STOP typing.mp3']);
  });

  it('returns a no-op when sound is off', async () => {
    const { loop } = await fresh({ sound: false });
    const stop = loop('typing');
    stop();
    expect(played).toEqual([]);
  });
});

// Read as source rather than imported: cityselect-screen pulls in d3 and 1.3MB
// of geo JSON, which is a lot of machinery for checking a lookup table.
describe('city ambience coverage', () => {
  const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

  it('gives every city on the select screen a bed', () => {
    const cities = [...src('../src/ui/screens/cityselect-screen.js')
      .matchAll(/\{ key: '([^']+)'/g)].map((m) => m[1]);
    const block = src('../src/utils/sfx.js').split('const CITY_BEDS = {')[1].split('};')[0];
    const mapped = [...block.matchAll(/'?([a-z_-]+)'?:\s*'(\w+)'/g)].map((m) => m[1]);

    expect(cities.length).toBeGreaterThan(0);
    expect(cities.filter((k) => !mapped.includes(k))).toEqual([]); // a new city would ship silent
    expect(mapped.filter((k) => !cities.includes(k))).toEqual([]); // a removed city would leave dead config
  });

  it('gives each city a distinct playback rate from its neighbours on the same bed', async () => {
    const { playCity } = await fresh();
    const rates = {};
    globalThis.Audio = class {
      constructor(src) { this.src = src; }
      play() { rates[this.src] = (rates[this.src] ?? []).concat(this.playbackRate); return Promise.resolve(); }
      pause() {}
    };
    ['tokyo', 'nyc', 'shenzhen', 'singapore'].forEach(playCity); // all four share the metro bed
    const metro = rates['./sfx/city-metro.mp3'];
    expect(metro).toHaveLength(4);
    expect(new Set(metro).size).toBe(4);
    metro.forEach((r) => { expect(r).toBeGreaterThanOrEqual(0.9); expect(r).toBeLessThanOrEqual(1.1); });
  });

  it('is silent when the setting is off, and does not burst when it is turned on', async () => {
    const { observe } = await fresh({ sound: false });
    observe(S({ personalFunds: 100 }), 'dispatch');
    observe(S({ personalFunds: 900 }), 'dispatch'); // would have been coins
    expect(played).toEqual([]);

    store.governed_settings = JSON.stringify({ sound: true });
    observe(S({ personalFunds: 900 }), 'dispatch'); // nothing new happened
    expect(played).toEqual([]);
    observe(S({ personalFunds: 950 }), 'dispatch');
    expect(played).toEqual(['coins.mp3']);
  });
});
