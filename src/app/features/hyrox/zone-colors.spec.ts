import { ZONE_COLORS, zoneColor } from './zone-colors';

describe('zone colours', () => {
  it('five steps; the 5a/5b/5c sub-zones share the last one', () => {
    expect(ZONE_COLORS).toHaveLength(5);
    expect(zoneColor(0)).toBe(ZONE_COLORS[0]);
    expect(zoneColor(4)).toBe(ZONE_COLORS[4]);
    expect(zoneColor(6)).toBe(ZONE_COLORS[4]);
  });
});
