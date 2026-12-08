/**
 * The club's weekly timetable (December 2026), copied once from the London Knights club
 * app so the timesheet starts ready to use. Loaded into an empty database only; after
 * that the admin keeps sessions up to date in Sessions. No link to the club app.
 */
export const CLUB_TIMETABLE: { name: string; group: string; day: number; start: string; end: string; venue: string }[] = [
  { name: 'U10/U12 mixed BEGINNERS/ INTERMEDIATE', group: 'U12', day: 1, start: '17:00', end: '18:00', venue: 'Kensington Leisure Centre' },
  { name: 'U14 boys ADVANCED - NBL team', group: 'U14', day: 1, start: '17:30', end: '19:00', venue: 'Kensington Aldridge Academy' },
  { name: 'U12 mixed ADVANCED - NBL team', group: 'U12', day: 1, start: '18:00', end: '19:30', venue: 'St Charles Catholic Sixth Form College' },
  { name: 'U18 Women ADVANCED - NBL team', group: 'U18', day: 2, start: '17:00', end: '18:30', venue: 'King Solomon Academy' },
  { name: 'SEN and children with disabilities, BEGINNERS/ INTERMEDIATE', group: 'SEN', day: 2, start: '18:00', end: '19:00', venue: 'St Charles Catholic Sixth Form College' },
  { name: 'U14/U16 Boys INTERMEDIATE - Development team', group: 'U16', day: 2, start: '18:00', end: '19:00', venue: 'St Charles Catholic Sixth Form College' },
  { name: 'U18 Men ADVANCED - NBL team', group: 'U18', day: 2, start: '19:00', end: '20:30', venue: 'Kensington Leisure Centre' },
  { name: 'U8/U10 mixed BEGINNERS', group: 'U10', day: 3, start: '17:30', end: '18:30', venue: 'Kensington Leisure Centre' },
  { name: 'U14 Girls ADVANCED - NBL team', group: 'U14', day: 3, start: '18:00', end: '19:30', venue: 'King Solomon Academy' },
  { name: 'U16 boys ADVANCED - NBL team', group: 'U16', day: 3, start: '18:00', end: '19:30', venue: 'Kensington Aldridge Academy' },
  { name: 'U10 mixed ADVANCED - CBL team', group: 'U10', day: 4, start: '17:30', end: '18:30', venue: 'Jubilee Community Leisure Centre' },
  { name: 'U12/U14 Girls Development (Thursday)', group: 'U14', day: 4, start: '17:30', end: '19:30', venue: 'Little Venice Sports Centre' },
  { name: 'U14 boys ADVANCED - NBL team', group: 'U14', day: 4, start: '17:30', end: '19:00', venue: 'Kensington Leisure Centre' },
  { name: 'U12 mixed ADVANCED - NBL team', group: 'U12', day: 4, start: '18:00', end: '19:00', venue: 'St Charles Catholic Sixth Form College' },
  { name: 'U12/U14 Girls INTERMEDIATE - Development team', group: 'U14', day: 4, start: '18:00', end: '20:00', venue: 'Little Venice Sports Centre' },
  { name: 'U18 Women ADVANCED - NBL team', group: 'U18', day: 4, start: '18:00', end: '19:30', venue: 'Kensington Leisure Centre' },
  { name: 'U12 mixed ADVANCED - CBL team', group: 'U12', day: 4, start: '18:30', end: '20:00', venue: 'Jubilee Community Leisure Centre' },
  { name: 'U8/U10 mixed BEGINNERS', group: 'U10', day: 5, start: '17:00', end: '18:00', venue: 'Academy Sport Westminster' },
  { name: 'U12/U14 mixed BEGINNERS', group: 'U14', day: 5, start: '18:00', end: '19:00', venue: 'Academy Sport Westminster' },
  { name: 'U16 boys ADVANCED - NBL team', group: 'U16', day: 5, start: '18:00', end: '19:30', venue: 'St Charles Catholic Sixth Form College' },
  { name: 'U18 Men ADVANCED - NBL team', group: 'U18', day: 5, start: '19:30', end: '21:00', venue: 'King Solomon Academy' },
  { name: 'U10 mixed ADVANCED - CBL team', group: 'U10', day: 6, start: '10:00', end: '11:30', venue: 'Jubilee Community Leisure Centre' },
  { name: 'U14/U16 mixed BEGINNERS/ INTERMEDIATE', group: 'U16', day: 6, start: '10:00', end: '12:00', venue: 'Moberly Sports Centre' },
  { name: 'U8/U10 Mixed Beginners', group: 'U10', day: 6, start: '10:00', end: '11:00', venue: 'Kensington Leisure Centre' },
  { name: 'U7 mixed BEGINNER', group: 'U7', day: 6, start: '10:30', end: '12:00', venue: 'King Solomon Academy' },
  { name: 'U12 mixed ADVANCED - NBL team', group: 'U12', day: 6, start: '11:00', end: '13:00', venue: 'St Charles Catholic Sixth Form College' },
  { name: 'U12/U14 Mixed Beginners', group: 'U12', day: 6, start: '11:00', end: '12:00', venue: 'Kensington Leisure Centre' },
  { name: 'U16 boys ADVANCED - NBL team', group: 'U16', day: 6, start: '11:00', end: '12:45', venue: 'Kensington Aldridge Academy' },
  { name: 'U16/U18 Girls INTERMEDIATE - Development team', group: 'U18', day: 6, start: '11:00', end: '12:00', venue: 'Little Venice Sports Centre' },
  { name: 'U12 mixed ADVANCED - CBL team', group: 'U12', day: 6, start: '11:30', end: '13:00', venue: 'Jubilee Community Leisure Centre' },
  { name: 'U18 Women ADVANCED - NBL team', group: 'U18', day: 6, start: '12:00', end: '14:00', venue: 'Little Venice Sports Centre' },
  { name: 'U8 mixed ADVANCED - COMPETITIVE Team', group: 'U8', day: 6, start: '12:00', end: '13:30', venue: 'King Solomon Academy' },
  { name: 'U14 boys ADVANCED - NBL team', group: 'U14', day: 6, start: '12:45', end: '14:30', venue: 'Kensington Aldridge Academy' },
  { name: 'U14 Girls ADVANCED - NBL team', group: 'U14', day: 6, start: '14:30', end: '16:15', venue: 'Kensington Aldridge Academy' },
  { name: 'U18 Men ADVANCED - NBL team', group: 'U18', day: 6, start: '16:15', end: '18:00', venue: 'Kensington Aldridge Academy' },
  { name: 'U12/U14 mixed BEGINNERS', group: 'U14', day: 0, start: '10:00', end: '11:30', venue: 'Academy Sport Westminster' },
  { name: 'U14 Girls ADVANCED - NBL team', group: 'U14', day: 0, start: '10:00', end: '11:30', venue: 'Church Street Community Leisure Centre' },
  { name: 'U7 mixed BEGINNER', group: 'U7', day: 0, start: '10:00', end: '11:00', venue: 'Kensington Leisure Centre' },
  { name: 'U9 mixed BEGINNERS', group: 'U9', day: 0, start: '11:00', end: '12:00', venue: 'Kensington Leisure Centre' },
  { name: 'U14/U16 Boys INTERMEDIATE - Development team', group: 'U16', day: 0, start: '11:30', end: '13:00', venue: 'Academy Sport Westminster' },
  { name: 'U16/U18 Girls INTERMEDIATE - Development team', group: 'U18', day: 0, start: '11:30', end: '13:00', venue: 'Academy Sport Westminster' },
  { name: 'U11 mixed BEGINNERS', group: 'U11', day: 0, start: '12:00', end: '13:00', venue: 'Kensington Leisure Centre' },
];

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const mins = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/** SQL that loads the timetable, only when the sessions table is still empty. */
export function timetableSql(): string {
  const values = CLUB_TIMETABLE.map((s) => `(${q(s.name)}, ${q(s.group)}, ${q(s.venue)}, ARRAY[${s.day}]::smallint[], ${mins(s.start)}, ${mins(s.end)})`).join(',\n  ');
  return `INSERT INTO sessions (name, group_name, venue, weekdays, start_min, end_min)
SELECT * FROM (VALUES
  ${values}
) AS t(name, group_name, venue, weekdays, start_min, end_min)
WHERE NOT EXISTS (SELECT 1 FROM sessions);`;
}
