import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStudentTowerState,
  getBuildingTier,
  INTERLAND_WORLDS,
} from './student-building';
import type { ClassData } from './types';

const sampleClass: ClassData = {
  id: 'class-test',
  name: '9º Ano Teste',
  subjects: ['Algoritmo e Lógica de Programação', 'Cultura digital'],
  schoolName: 'Escola Teste',
  startDate: '2026-02-01',
  endDate: '2026-12-18',
  teacherId: 'teacher-1',
  students: [
    {
      id: 's1',
      name: 'Ana',
      avatar: '',
      points: 40,
      skills: {
        Criatividade: 85,
        'Raciocínio lógico': 80,
      },
    },
  ],
  contents: [
    {
      id: 'a1',
      title: 'Fluxogramas Básicos',
      type: 'Text',
      description: 'Estudo de fluxogramas',
      start: '2026-03-01T08:00:00',
      end: '2026-12-01T23:59:00',
      color: '#1d4ed8',
      maxPoints: 10,
      deliveredBy: ['s1'],
      subject: 'Algoritmo e Lógica de Programação',
    },
    {
      id: 'a2',
      title: 'Estruturas Condicionais',
      type: 'Atividade de Programação',
      description: JSON.stringify({
        description: 'Implementar condicionais',
        repository: 'https://example.com',
      }),
      start: '2026-03-10T08:00:00',
      end: '2026-12-10T23:59:00',
      color: '#1d4ed8',
      maxPoints: 10,
      deliveredBy: [],
      inProgressBy: ['s1'],
      subject: 'Algoritmo e Lógica de Programação',
    },
    {
      id: 'a3',
      title: 'Cidadania e Ética Digital',
      type: 'Atividade',
      description: 'Atividade sobre empatia online',
      start: '2026-03-15T08:00:00',
      end: '2026-12-15T23:59:00',
      color: '#d97706',
      maxPoints: 10,
      deliveredBy: ['s1'],
      subject: 'Cultura digital',
    },
  ],
  attendance: [],
};

describe('student-building domain logic', () => {
  it('builds one floor per completed activity and tracks pending work', () => {
    const state = buildStudentTowerState('s1', sampleClass, []);

    assert.equal(state.totalFloors, 2);
    assert.equal(state.completedActivitiesCount, 2);
    assert.equal(state.totalActivitiesCount, 3);
    assert.equal(state.pendingActivities.length, 1);
    assert.equal(state.pendingActivities[0].id, 'a2');
    assert.equal(state.floors[0].floorNumber, 1);
    assert.equal(state.floors[1].floorNumber, 2);
    assert.equal(state.tier.level, 2);
    assert.equal(state.tier.name, 'Edifício Maker');
  });

  it('adds Interland bonus floors and XP when Interland realms are completed', () => {
    const baseState = buildStudentTowerState('s1', sampleClass, []);
    const grownState = buildStudentTowerState('s1', sampleClass, [
      'reality-river',
      'tower-of-treasure',
    ]);

    assert.equal(grownState.totalFloors, baseState.totalFloors + 2);
    assert.equal(grownState.completedInterlandCount, 2);
    assert.equal(grownState.totalInterlandCount, INTERLAND_WORLDS.length);
    assert.equal(grownState.totalXp, baseState.totalXp + 30);
    assert.equal(grownState.tier.level, 3);
    assert.equal(grownState.tier.name, 'Torre de Inovação');
    assert.ok(
      grownState.floors.some(
        (f) => f.source === 'interland' && f.title.includes('Rio da Realidade')
      )
    );
  });

  it('aggregates discipline progress accurately across class activities and Interland', () => {
    const state = buildStudentTowerState('s1', sampleClass, ['kind-kingdom']);
    const algo = state.disciplineProgress.find(
      (d) => d.subject === 'Algoritmo e Lógica de Programação'
    );
    const cultura = state.disciplineProgress.find(
      (d) => d.subject === 'Cultura digital'
    );

    assert.ok(algo);
    assert.equal(algo.completed, 1);
    assert.equal(algo.total, 2);
    assert.equal(algo.inProgress, 1);
    assert.equal(algo.percent, 50);

    assert.ok(cultura);
    // 1 class activity + 2 Interland worlds in Cultura digital = 3 total; 1 activity + 1 Interland completed = 2
    assert.equal(cultura.completed, 2);
    assert.equal(cultura.total, 3);
    assert.equal(cultura.percent, 67);
  });

  it('scales building tiers correctly from 0 to 6+ floors', () => {
    assert.equal(getBuildingTier(0).level, 1);
    assert.equal(getBuildingTier(1).level, 1);
    assert.equal(getBuildingTier(2).level, 2);
    assert.equal(getBuildingTier(4).level, 3);
    assert.equal(getBuildingTier(6).level, 4);
    assert.equal(getBuildingTier(6).nextTierFloors, null);
  });
});
