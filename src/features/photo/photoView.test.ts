import { isUnchanged, MAX_ZOOM, moveBy, startView, turnBy, zoomTo } from './photoView.ts';

test('nespremenjen pogled', () => {
  expect(isUnchanged(startView())).toBe(true);
  expect(isUnchanged(startView(1.2))).toBe(false);
  expect(isUnchanged(turnBy(startView(), 360))).toBe(true);
});

test('točka pod prsti ostane pri povečavi na mestu', () => {
  const center = { x: 0.2, y: -0.1 };
  const view = zoomTo(startView(), 2, center);
  // Slikovna točka, ki je bila pod prsti, je po povečavi na istem mestu.
  expect(view.x + center.x * 2).toBeCloseTo(center.x);
  expect(view.y + center.y * 2).toBeCloseTo(center.y);
});

test('povečava in premik imata meje', () => {
  expect(zoomTo(startView(), 100).zoom).toBe(MAX_ZOOM);
  expect(moveBy(startView(), 5, -5)).toMatchObject({ x: 0.5, y: -0.5 });
});

test('zasuk vrti sliko okoli središča kroga', () => {
  const view = turnBy({ turn: 0, zoom: 2, x: 0.3, y: 0 }, 90);
  expect(view.turn).toBe(90);
  expect(view.x).toBeCloseTo(0);
  expect(view.y).toBeCloseTo(0.3);
  expect(turnBy(startView(), 190).turn).toBe(-170);
});
