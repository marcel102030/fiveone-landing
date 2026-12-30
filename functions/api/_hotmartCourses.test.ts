import { describe, expect, it } from 'vitest';
import { coursesForProduct, FULL_COURSE_CERTIFICATE, JORNADA_STAGES, lessonsForCertificate, parseOrderDate, presaleLaunchLabel, PRESALE_LAUNCH, VIVA_COURSE_ID } from './_hotmartCourses';
import { COURSE_LAUNCH_DATES, FULL_COURSE_CERTIFICATE as CLIENT_FULL } from '../../src/features/plataforma/config/courseLaunch';
import { VIVA_LAUNCH_DATE } from '../../src/features/institucional/data/courses';

describe('compra → curso', () => {
  it('Viva o seu Chamado matricula só no próprio curso, nunca na Jornada', () => {
    expect(coursesForProduct(VIVA_COURSE_ID)).toEqual([VIVA_COURSE_ID]);
  });
  it('Jornada continua matriculando nas 5 etapas', () => {
    expect(coursesForProduct('DESCOBERTA')).toEqual(JORNADA_STAGES);
  });
  it('produto sem curso não matricula em nada', () => {
    expect(coursesForProduct(null)).toEqual([]);
  });
});

describe('data de lançamento', () => {
  it('é a mesma no site, na plataforma e nos e-mails', () => {
    const server = new Date(PRESALE_LAUNCH[VIVA_COURSE_ID]).getTime();
    expect(VIVA_LAUNCH_DATE.getTime()).toBe(server);
    expect(COURSE_LAUNCH_DATES[VIVA_COURSE_ID].getTime()).toBe(server);
  });
  it('aparece no e-mail só antes do lançamento', () => {
    const t = new Date(PRESALE_LAUNCH[VIVA_COURSE_ID]).getTime();
    expect(presaleLaunchLabel(VIVA_COURSE_ID, t - 1)).toBe('10 de fevereiro');
    expect(presaleLaunchLabel(VIVA_COURSE_ID, t)).toBeNull();
    expect(presaleLaunchLabel('DESCOBERTA', t - 1)).toBeNull();
  });
});

describe('certificado', () => {
  const now = new Date('2027-02-11T12:00:00Z').getTime();
  const lessons = [
    { id: 'a', status: 'scheduled', release_at: '2027-02-10T12:00:00Z' },
    { id: 'b', status: 'scheduled', release_at: '2027-02-17T12:00:00Z' },
  ];
  it('no Viva, só depois que a última aula abriu', () => {
    expect(lessonsForCertificate(VIVA_COURSE_ID, lessons, now)).toBeNull();
    expect(lessonsForCertificate(VIVA_COURSE_ID, lessons, new Date('2027-02-18T12:00:00Z').getTime())).toEqual(['a', 'b']);
  });
  it('nos demais cursos, continua contando só as aulas abertas', () => {
    expect(lessonsForCertificate('DESCOBERTA', lessons, now)).toEqual(['a']);
  });
  it('a lista é a mesma no servidor e na plataforma', () => {
    expect(CLIENT_FULL).toEqual(FULL_COURSE_CERTIFICATE);
  });
});

describe('data do pedido da Hotmart', () => {
  it('aceita milissegundos e ISO, e ignora valor inválido', () => {
    const ms = Date.UTC(2027, 1, 9);
    expect(parseOrderDate(ms)?.getTime()).toBe(ms);
    expect(parseOrderDate(String(ms))?.getTime()).toBe(ms);
    expect(parseOrderDate('2027-02-09T00:00:00Z')?.getTime()).toBe(ms);
    expect(parseOrderDate('ontem')).toBeNull();
    expect(parseOrderDate(undefined)).toBeNull();
  });
});
