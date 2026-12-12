import { describe, it, expect } from 'vitest';
import { cleanWireHeadline, MAX_WIRE_HEADLINE } from '../src/engine/cross-game-news.js';
import { renderNewspaper } from '../src/ui/screens/newspaper-screen.js';

describe('wire headlines from other players', () => {
  it('renders an injected headline as text, not HTML', () => {
    const html = renderNewspaper({
      turn: 2, outlet: 'Daily', masthead: 'm',
      crossGame: [{ headline: '<img src=x onerror="alert(1)">' }],
    });
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  });

  it('caps length and drops non-strings', () => {
    expect(cleanWireHeadline('a'.repeat(5000)).length).toBe(MAX_WIRE_HEADLINE);
    expect(cleanWireHeadline({ x: 1 })).toBe('');
    expect(cleanWireHeadline('  two\n\nlines  ')).toBe('two lines');
  });
});
