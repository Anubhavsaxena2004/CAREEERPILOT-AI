import { describe, expect, it } from 'vitest';

import { damerauLevenshtein, fuzzyMatchesQuery, fuzzyScoreText } from './fuzzySearch';

describe('fuzzySearch', () => {
  it('computes optimal string alignment distance including adjacent swaps', () => {
    expect(damerauLevenshtein('react', 'raect')).toBe(1);
    expect(damerauLevenshtein('python', 'pythn')).toBe(1);
    expect(damerauLevenshtein('development', 'devlopment')).toBe(1);
  });

  it('matches misspelled job titles and stems', () => {
    expect(fuzzyMatchesQuery('Full Stack Web Developer React', 'web devlopment')).toBe(true);
    expect(fuzzyMatchesQuery('Backend Python Engineer', 'pythn enginer')).toBe(true);
    expect(fuzzyMatchesQuery('Frontend React.js Intern', 'raect')).toBe(true);
    expect(fuzzyMatchesQuery('Data Analyst SQL', 'javscript')).toBe(false);
  });

  it('ranks exact matches above fuzzy matches', () => {
    const exact = fuzzyScoreText('Python Backend Engineer', 'python');
    const fuzzy = fuzzyScoreText('Python Backend Engineer', 'pythn');
    expect(exact).toBeGreaterThan(fuzzy);
    expect(fuzzy).toBeGreaterThan(0);
  });
});
