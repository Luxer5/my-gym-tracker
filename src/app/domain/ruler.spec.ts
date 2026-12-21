import { ratioIn, rulerMarks } from './ruler';

describe('ruler', () => {
  it('ratioIn: from 0 to 1, clamped to the ends', () => {
    expect(ratioIn(6, 6, 20)).toBe(0);
    expect(ratioIn(13, 6, 20)).toBe(0.5);
    expect(ratioIn(20, 6, 20)).toBe(1);
    expect(ratioIn(2, 6, 20)).toBe(0);
    expect(ratioIn(25, 6, 20)).toBe(1);
  });

  it('rulerMarks: lit up to the cursor, higher around it and on the main values', () => {
    const marks = rulerMarks(56, 0.5, 8, 4);
    expect(marks).toHaveLength(57);
    expect(marks.filter((m) => m.on)).toHaveLength(29);
    expect(marks[28].height).toBe(0.88);
    expect(marks[0].height).toBe(0.5);
    expect(marks[4].height).toBe(0.38);
    expect(marks[1].height).toBe(0.2);
  });
});
