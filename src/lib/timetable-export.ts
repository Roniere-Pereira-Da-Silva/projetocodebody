'use client';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import writeXlsxFile from 'write-excel-file/browser';
import type { ClassData, DayOfWeek, TimetableLesson, User } from './types';
import {
  buildTimetableExportRows,
  getDayLabel,
  organizeDayIntoTeacherBoards,
  validateTimetable,
} from './timetable-engine';

export interface ExportTimetableParams {
  lessons: TimetableLesson[];
  teachers: User[];
  classes: ClassData[];
  schoolName: string;
  selectedDay?: DayOfWeek;
  mode: 'boards' | 'week' | 'day' | 'teacher' | 'class';
  filterId?: string;
}

/**
 * Generates and downloads a print-ready PDF for finalized Trello teacher boards or weekly views.
 */
export function exportTimetableToPdf({
  lessons,
  teachers,
  classes,
  schoolName,
  selectedDay,
  mode,
  filterId,
}: ExportTimetableParams) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));

  const dateStr = new Date().toLocaleDateString('pt-BR');
  let subtitle = 'Grade Semanal Completa';
  if (mode === 'boards' && selectedDay) {
    subtitle = `Quadros Organizados por Professor — ${getDayLabel(selectedDay)}`;
  } else if (mode === 'day' && selectedDay) {
    subtitle = `Horários de ${getDayLabel(selectedDay)}`;
  } else if (mode === 'teacher' && filterId) {
    subtitle = `Horário Individual — ${teacherMap.get(filterId) || 'Professor'}`;
  } else if (mode === 'class' && filterId) {
    subtitle = `Horário da Turma — ${classMap.get(filterId) || 'Turma'}`;
  }

  // Header band
  doc.setFillColor(24, 34, 56);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`Codebody · Central de Horários`, 36, 30);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${schoolName}  |  ${subtitle}  |  Emitido em ${dateStr}`, 36, 50);

  if (mode === 'boards' && selectedDay) {
    const boards = organizeDayIntoTeacherBoards(lessons, selectedDay, teachers);
    const maxRows = Math.max(1, ...boards.map((b) => b.lessons.length));
    const head = [boards.map((b) => `${b.teacher.name}\n(${b.lessons.length} aulas)`)];

    const body: string[][] = [];
    for (let r = 0; r < maxRows; r++) {
      body.push(
        boards.map((b) => {
          const item = b.lessons[r];
          if (!item) return '—';
          const cls = classMap.get(item.classId) || 'Sem turma';
          return `${item.startTime}–${item.endTime}\n${cls}\n${item.subject}\nSala: ${item.room}`;
        })
      );
    }

    autoTable(doc, {
      startY: 86,
      head: boards.length > 0 ? head : [['Sem professores alocados neste dia']],
      body: boards.length > 0 ? body : [['Adicione aulas para gerar o quadro.']],
      styles: {
        fontSize: 8.5,
        cellPadding: 8,
        valign: 'top',
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
      },
      headStyles: {
        fillColor: [67, 56, 202],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  } else {
    let filtered = lessons;
    if (mode === 'day' && selectedDay) {
      filtered = lessons.filter((l) => l.day === selectedDay);
    } else if (mode === 'teacher' && filterId) {
      filtered = lessons.filter((l) => l.teacherId === filterId);
    } else if (mode === 'class' && filterId) {
      filtered = lessons.filter((l) => l.classId === filterId);
    }

    const rows = buildTimetableExportRows(filtered, teachers, classes);
    autoTable(doc, {
      startY: 86,
      head: [['Dia', 'Horário', 'Professor', 'Turma', 'Disciplina', 'Sala']],
      body:
        rows.length > 0
          ? rows.map((r) => [
              r.day,
              r.timeRange,
              r.teacher,
              r.className,
              r.subject,
              r.room,
            ])
          : [['—', '—', 'Nenhuma aula cadastrada para este filtro', '—', '—', '—']],
      styles: {
        fontSize: 9,
        cellPadding: 7,
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
      },
      headStyles: {
        fillColor: [67, 56, 202],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });
  }

  // Append validation summary if any conflicts exist
  const conflicts = validateTimetable(lessons, teachers, classes);
  if (conflicts.length > 0) {
    const finalY =
      ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
        ?.finalY ?? 140) + 22;
    doc.setTextColor(180, 35, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      `Atenção: ${conflicts.length} pendência(s) de validação detectada(s) na grade`,
      36,
      Math.min(finalY, doc.internal.pageSize.getHeight() - 60)
    );
  }

  const safeSlug = subtitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  doc.save(`codebody-horarios-${safeSlug}.pdf`);
}

/**
 * Generates and downloads a multi-sheet Excel (.xlsx) workbook with full schedule & validation report.
 */
export async function exportTimetableToExcel({
  lessons,
  teachers,
  classes,
  schoolName,
}: Omit<ExportTimetableParams, 'mode'>) {
  const rows = buildTimetableExportRows(lessons, teachers, classes);
  const conflicts = validateTimetable(lessons, teachers, classes);

  const headerRow = [
    { value: 'Dia da Semana', fontWeight: 'bold' as const },
    { value: 'Horário', fontWeight: 'bold' as const },
    { value: 'Professor', fontWeight: 'bold' as const },
    { value: 'Turma', fontWeight: 'bold' as const },
    { value: 'Disciplina', fontWeight: 'bold' as const },
    { value: 'Sala', fontWeight: 'bold' as const },
  ];

  const weekSheet = [
    headerRow,
    ...rows.map((r) => [
      { type: String, value: r.day },
      { type: String, value: r.timeRange },
      { type: String, value: r.teacher },
      { type: String, value: r.className },
      { type: String, value: r.subject },
      { type: String, value: r.room },
    ]),
  ];

  const byTeacherSorted = [...rows].sort((a, b) =>
    a.teacher.localeCompare(b.teacher)
  );
  const teacherSheet = [
    headerRow,
    ...byTeacherSorted.map((r) => [
      { type: String, value: r.day },
      { type: String, value: r.timeRange },
      { type: String, value: r.teacher },
      { type: String, value: r.className },
      { type: String, value: r.subject },
      { type: String, value: r.room },
    ]),
  ];

  const byClassSorted = [...rows].sort((a, b) =>
    a.className.localeCompare(b.className)
  );
  const classSheet = [
    headerRow,
    ...byClassSorted.map((r) => [
      { type: String, value: r.day },
      { type: String, value: r.timeRange },
      { type: String, value: r.teacher },
      { type: String, value: r.className },
      { type: String, value: r.subject },
      { type: String, value: r.room },
    ]),
  ];

  const conflictSheet = [
    [
      { value: 'Tipo', fontWeight: 'bold' as const },
      { value: 'Severidade', fontWeight: 'bold' as const },
      { value: 'Dia', fontWeight: 'bold' as const },
      { value: 'Descrição', fontWeight: 'bold' as const },
    ],
    ...(conflicts.length > 0
      ? conflicts.map((c) => [
          { type: String, value: c.type },
          { type: String, value: c.severity === 'error' ? 'Conflito' : 'Aviso' },
          { type: String, value: getDayLabel(c.day) },
          { type: String, value: c.message },
        ])
      : [
          [
            { type: String, value: 'OK' },
            { type: String, value: 'Sem conflitos' },
            { type: String, value: 'Semana Completa' },
            {
              type: String,
              value: `Nenhum conflito detectado na grade de ${schoolName}.`,
            },
          ],
        ]),
  ];

  const colWidths = [
    { width: 18 },
    { width: 16 },
    { width: 26 },
    { width: 26 },
    { width: 30 },
    { width: 18 },
  ];

  await writeXlsxFile([weekSheet, teacherSheet, classSheet, conflictSheet], {
    sheets: ['Semana Completa', 'Por Professor', 'Por Turma', 'Validação'],
    columns: [
      colWidths,
      colWidths,
      colWidths,
      [{ width: 22 }, { width: 14 }, { width: 18 }, { width: 65 }],
    ],
    fileName: `codebody-horarios-${new Date().toISOString().slice(0, 10)}.xlsx`,
  });
}
