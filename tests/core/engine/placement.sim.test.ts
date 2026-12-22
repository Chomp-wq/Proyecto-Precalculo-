/**
 * Simulación de la evaluación inicial con el currículo completo (371 temas, todos disponibles).
 * Estudiantes sintéticos con descuidos del 8 % y aciertos por suerte del 10 %.
 * Con SIM_OUT=ruta se escribe la tabla completa (para docs/ENGINE_API.md).
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { questionBudget } from '@/core/engine';
import { GOALS, profiles, simulatePlacement, type PlacementStats } from './sim';

const SEEDS = [1, 2, 3];
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

describe('colocación con 371 temas (simulación)', () => {
  it('es precisa, corta y rápida', async () => {
    const rows: PlacementStats[] = [];
    for (const p of profiles()) {
      for (const goal of Object.keys(GOALS)) {
        for (const seed of SEEDS) rows.push(await simulatePlacement(p, goal, seed));
      }
    }
    if (process.env.SIM_OUT) {
      writeFileSync(
        process.env.SIM_OUT,
        rows
          .map(
            (r) =>
              `${r.profile.padEnd(22)} ${r.goal.padEnd(7)} asked=${String(r.asked).padStart(2)} scope=${String(r.scope).padStart(3)} falseM=${String(r.falseMastered).padStart(3)} falseU=${String(r.falseUnmastered).padStart(3)} maxMs=${r.maxMs.toFixed(1)}`,
          )
          .join('\n'),
      );
    }
    // Presupuesto de preguntas por tamaño del alcance.
    for (const r of rows) {
      expect(r.asked).toBeLessThanOrEqual(questionBudget(r.scope));
    }
    // Cómputo por pregunta: objetivo < 50 ms (en reposo el máximo medido es ≈ 15 ms). Se compara la mediana,
    // no el máximo: con la máquina cargada un solo parón del sistema haría fallar una prueba correcta.
    const times = rows.map((r) => r.meanMs).sort((x, y) => x - y);
    expect(times[Math.floor(times.length / 2)]).toBeLessThan(50);
    expect(Math.max(...rows.map((r) => r.asked))).toBeLessThanOrEqual(35);
    // Error de clasificación (falsos dominados + falsos no dominados) sobre el tamaño del alcance.
    const structured = rows.filter((r) => r.profile !== 'precalculo-irregular');
    const err = (rs: PlacementStats[]) => mean(rs.map((r) => (r.falseMastered + r.falseUnmastered) / r.scope));
    expect(err(structured)).toBeLessThan(0.04);
    expect(err(rows)).toBeLessThan(0.07);
    // El estudiante que lo sabe todo no responde de más.
    const full = rows.filter((r) => r.profile === 'diferencial-completo' && r.goal !== 'todos');
    expect(mean(full.map((r) => r.asked))).toBeLessThan(12);
  }, 120_000);

  it('un estudiante que falla lo básico no recibe cálculo avanzado', async () => {
    const novato = profiles().find((p) => p.name === 'novato')!;
    const rs = [];
    for (const seed of SEEDS) rs.push(await simulatePlacement(novato, 'todos', seed));
    expect(mean(rs.map((x) => x.hopeless))).toBeLessThan(2);
    const r = rs[0];
    expect(r.asked).toBeLessThanOrEqual(questionBudget(r.scope));
    expect(r.falseMastered / r.scope).toBeLessThan(0.05);
  });
});
