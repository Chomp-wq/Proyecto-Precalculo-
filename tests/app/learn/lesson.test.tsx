// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LessonScreen } from '@/app/lesson/LessonScreen';
import { Shell, learnRig, sectionOrder } from './helpers';

afterEach(() => cleanup());

describe('lección', () => {
  it('smoke', async () => {
    const rig = await learnRig();
    render(<Shell engine={rig.engine} at="/tema/plano/puntos-distancia" path="/tema/:unitId/:slug"><LessonScreen /></Shell>);
    await screen.findByText('Idea clave');
    console.log(sectionOrder());
    console.log(document.body.textContent?.slice(0, 600));
  });
});
