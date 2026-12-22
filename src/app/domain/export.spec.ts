import { demoData } from '../core/data/demo-data';
import { CSV_TABLES, TrainingData, backupFile, csvFile, toCsv } from './export';

const NOW = new Date(2026, 9, 7, 10, 0);
const BOM = '\uFEFF';

const data = (): TrainingData => {
  const { exercises, records, ...rest } = demoData();
  return { ...rest, exercises: exercises.map((e) => ({ ...e, records: records[e.id] })) };
};
const csv = (key: string, d = data()) =>
  csvFile(
    CSV_TABLES.find((t) => t.key === key)!,
    d,
    NOW,
  ).content;
const lines = (text: string) => text.replace(BOM, '').trimEnd().split('\r\n');

describe('export', () => {
  it('the backup has everything, as it is stored', () => {
    const file = backupFile(data(), NOW);
    expect(file.name).toBe('gym-log-2026-10-07.json');
    expect(JSON.parse(file.content)).toEqual({
      app: 'GYM LOG',
      version: 1,
      exportedAt: NOW.toISOString(),
      ...data(),
    });
  });

  it('toCsv: semicolons, decimal comma and quotes where they are needed', () => {
    expect(toCsv([['a', 1.25, null, undefined, 'b;c', 'dice "ya"', 'dos\nlíneas']])).toBe(
      `${BOM}a;1,25;;;"b;c";"dice ""ya""";"dos\nlíneas"\r\n`,
    );
  });

  it('toCsv: a text is never taken for a formula; a number keeps its sign', () => {
    expect(lines(toCsv([['=1+1', '+5', '-x', '@a', 'a=b', -5]]))).toEqual([
      "'=1+1;'+5;'-x;'@a;a=b;-5",
    ]);
  });

  it('Gym: one row per record with its exercise', () => {
    expect(csvFile(CSV_TABLES[0], data(), NOW).name).toBe('gym-log-gym-2026-10-07.csv');
    expect(lines(csv('gym'))).toEqual([
      'Ejercicio;Categoría;Marca;Peso;Unidad;Fecha;Nota',
      'Sentadilla;Piernas;PR;140;kg;2026-09-20;sin faja',
      'Sentadilla;Piernas;5RM;115;kg;2026-09-02;',
      'Sentadilla;Piernas;PR;130;kg;2026-06-15;',
      'Press banca;Empuje;3RM;85;kg;2026-08-28;pausa en el pecho',
      'Press banca;Empuje;PR;95;kg;2026-07-10;',
    ]);
  });

  it('Hyrox and run tests: times with their hours, so a sheet reads them as times', () => {
    expect(lines(csv('hyrox')).slice(0, 2)).toEqual([
      'Estación;Distancia o peso;Unidad;Tiempo;Segundos;Fecha;Nota',
      'SkiErg;1000;m;0:03:48;228;2026-09-25;',
    ]);
    const tests = lines(csv('tests'));
    expect(tests[1]).toBe('Test VAM;1380;;;;;2026-09-15;pista');
    expect(tests[3]).toBe("Test Jim Vance 30';;0:05:52;352;176;;2026-08-28;");
  });

  it('races: the 16 splits in race order and the Roxzone', () => {
    const [head, valencia] = lines(csv('carreras')).map((l) => l.split(';'));
    expect(head.slice(7, 11)).toEqual(['Running 1', 'SkiErg', 'Running 2', 'Sled Push']);
    expect(valencia).toHaveLength(head.length);
    expect(valencia.slice(0, 11)).toEqual([
      'HYROX Valencia',
      '2025-11-15',
      'HYROX Men',
      '30-34',
      'Atleta Demo',
      '1:27:20',
      '5240',
      '0:04:32',
      '0:04:32',
      '0:04:58',
      '0:03:25',
    ]);
    expect(valencia.slice(-4)).toEqual(['0:07:32', '812', '143', 'Primera carrera']);
  });

  it('paces: both units; without data, only the header', () => {
    expect(lines(csv('ritmos'))[2]).toBe('Cinta;0:04:48;12,5');
    const none: TrainingData = { exercises: [], hyrox: [], runTests: [], races: [], paces: [] };
    for (const t of CSV_TABLES) expect(lines(csv(t.key, none))).toHaveLength(1);
  });
});
