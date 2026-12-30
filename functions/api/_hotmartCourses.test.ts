import { describe, expect, it } from 'vitest';
import { coursesForProduct, JORNADA_STAGES, presaleLaunchLabel, PRESALE_LAUNCH, VIVA_COURSE_ID } from './_hotmartCourses';
import { COURSE_LAUNCH_DATES } from '../../src/features/plataforma/config/courseLaunch';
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
