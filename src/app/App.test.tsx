import { act, screen, waitFor, within } from '@testing-library/react';
import { renderApp, toast } from '@/test/renderApp.tsx';

const title = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });
const progress = () => screen.getByTestId('progress');
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('prijava', () => {
  test('ključ odpre zbirko in ostane zapisan', async () => {
    const { user } = await renderApp({ loggedIn: false });
    await user.type(screen.getByLabelText('Tvoj ključ'), 'nov-ključ');
    await user.click(button('Odpri zbirko'));
    expect(await title('Moja zbirka')).toBeVisible();
    expect(localStorage.getItem('kljuc')).toBe('"nov-ključ"');
    expect(screen.getByText('Tapni kovanec, ki ga imaš, in ga dodaj.')).toBeVisible();
  });

  test('brez interneta ostane na prijavi, vpisani ključ se ne izgubi', async () => {
    const { user, server } = await renderApp({ loggedIn: false });
    server.offline = true;
    await user.type(screen.getByLabelText('Tvoj ključ'), 'nov-ključ');
    await user.click(button('Odpri zbirko'));
    expect(await toast('Ni povezave z internetom.')).toBeInTheDocument();
    expect(screen.getByLabelText('Tvoj ključ')).toHaveValue('nov-ključ');
    expect(localStorage.getItem('kljuc')).toBeNull();
  });

  test('zamenjava ključa vpraša in pozabi zbirko', async () => {
    const { user } = await renderApp({ owned: ['SI-2025-1'] });
    await user.click(button('Zamenjaj ključ'));
    await user.click(button('Prekliči'));
    expect(await title('Moja zbirka')).toBeVisible();
    await user.click(button('Zamenjaj ključ'));
    await user.click(button('Zamenjaj'));
    expect(await screen.findByLabelText('Tvoj ključ')).toBeVisible();
    expect(localStorage.getItem('zbirka')).toBeNull();
  });
});

describe('zbirka', () => {
  test('pokaže napredek, iskanje pa zoži obe polovici', async () => {
    const { user } = await renderApp({ owned: ['SI-2022-1', 'SI-2025-1'] });
    expect(progress()).toHaveTextContent('2 od 601');
    await user.type(screen.getByLabelText('Išči po zbirki'), 'slovenija 2022');
    expect(progress()).toHaveTextContent('1 od 2');
    await user.type(screen.getByLabelText('Išči po zbirki'), ' qwxzy');
    expect(screen.getByText('Ni zadetkov.')).toBeVisible();
  });

  test('izbira države', async () => {
    const { user } = await renderApp({ owned: ['SI-2022-1'] });
    await user.click(button('Država: Vse države'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Slovenija/ }));
    expect(button('Država: Slovenija')).toBeVisible();
    expect(progress()).toHaveTextContent(/^1 od \d\d?vredno/);
  });
});

describe('kovanec', () => {
  test('dodajanje je vidno takoj in shranjeno na strežniku', async () => {
    const { user, collection } = await renderApp({ path: '/kovanec/SI-2025-1' });
    await user.click(button('Dodaj v zbirko'));
    expect(screen.getByLabelText('Število kosov')).toHaveTextContent('1');
    expect(await toast('Dodano. V zbirki imaš 1 od 601.')).toBeInTheDocument();
    await waitFor(async () => expect((await collection())['SI-2025-1']?.qty).toBe(1));
  });

  test('brez interneta se dodajanje razveljavi', async () => {
    const { user, server } = await renderApp({ path: '/kovanec/SI-2025-1' });
    server.offline = true;
    await user.click(button('Dodaj v zbirko'));
    expect(await toast('Brez interneta zbirke ni mogoče spremeniti.')).toBeInTheDocument();
    expect(button('Dodaj v zbirko')).toBeVisible();
  });

  test('gumb za nazaj zapre odprto vprašanje', async () => {
    const { user, collection } = await renderApp({
      path: '/kovanec/SI-2025-1',
      owned: ['SI-2025-1'],
    });
    await user.click(button('Odstrani kos'));
    expect(screen.getByRole('dialog')).toBeVisible();
    act(() => void dispatchEvent(new PopStateEvent('popstate')));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await collection())['SI-2025-1']?.qty).toBe(1);
  });

  test('po dodajanju fokus ostane pri številu kosov', async () => {
    const { user } = await renderApp({ path: '/kovanec/SI-2025-1' });
    await user.click(button('Dodaj v zbirko'));
    expect(screen.getByRole('group', { name: 'Kovanec v zbirki' })).toHaveFocus();
  });

  test('hitri dotiki se seštejejo, zadnji kos vpraša', async () => {
    const { user, collection } = await renderApp({
      path: '/kovanec/SI-2025-1',
      owned: ['SI-2025-1'],
    });
    await user.click(button('Dodaj kos'));
    await user.click(button('Dodaj kos'));
    expect(screen.getByLabelText('Število kosov')).toHaveTextContent('3');
    await user.click(button('Odstrani kos'));
    await user.click(button('Odstrani kos'));
    await user.click(button('Odstrani kos'));
    await user.click(button('Prekliči'));
    await waitFor(async () => expect((await collection())['SI-2025-1']?.qty).toBe(1));
    await user.click(button('Odstrani kos'));
    await user.click(button('Odstrani'));
    expect(button('Dodaj v zbirko')).toBeVisible();
    await waitFor(async () => expect(await collection()).toEqual({}));
  });

  test('zadnji kovanec podskupine to pove', async () => {
    const { user } = await renderApp({
      path: '/kovanec/EE-2018-1',
      owned: ['LT-2018-2', 'LV-2018-2'],
    });
    await user.click(button('Dodaj v zbirko'));
    expect(await toast(/^Podskupina je polna/)).toBeInTheDocument();
  });

  test('neznan naslov ponudi pot domov', async () => {
    const { user } = await renderApp({ path: '/kovanec/XX-2000-1' });
    await user.click(screen.getByRole('link', { name: 'Odpri mojo zbirko' }));
    expect(await title('Moja zbirka')).toBeVisible();
  });
});

describe('preveri', () => {
  const reply = (country: string, year: string, design: string) =>
    `VRSTA: spominski\nDRŽAVA: ${country}\nLETO: ${year}\nMOTIV: ${design}`;

  async function check(text: string, owned: string[] = []) {
    const app = await renderApp({ path: '/preveri', owned });
    vi.spyOn(navigator.clipboard, 'readText').mockResolvedValue(text);
    await app.user.click(button('Prilepi Claudov odgovor'));
    return app;
  }

  test('kovanec, ki ga že imaš', async () => {
    await check(reply('SI', '2025', 'Miki Muster'), ['SI-2025-1']);
    expect(await screen.findByText('Tega že imaš')).toBeVisible();
  });

  test('redek kovanec; po dodajanju odgovor izgine', async () => {
    const { user } = await check(reply('MC', '2007', 'Grace Kelly'));
    expect(await screen.findByText('Vzemi, zelo redek je')).toBeVisible();
    await user.click(button('Dodaj v zbirko'));
    await waitFor(() => expect(screen.queryByText(/^Vzemi/)).not.toBeInTheDocument());
    expect(button('Dodaj svojo sliko')).toBeVisible();
  });

  test('če dodajanje ne uspe, odgovor spet velja', async () => {
    const { user, server } = await check(reply('MC', '2007', 'Grace Kelly'));
    expect(await screen.findByText('Vzemi, zelo redek je')).toBeVisible();
    server.offline = true;
    await user.click(button('Dodaj v zbirko'));
    expect(await toast('Brez interneta zbirke ni mogoče spremeniti.')).toBeInTheDocument();
    expect(screen.getByText('Vzemi, zelo redek je')).toBeVisible();
    expect(button('Dodaj v zbirko')).toBeVisible();
  });

  test.each([false, true])(
    'pozen odgovor strežnika te ne vrne na kovanec (brez interneta: %s)',
    async (offline) => {
      const { user, server } = await check(reply('MC', '2007', 'Grace Kelly'));
      await screen.findByText('Vzemi, zelo redek je');
      const { promise, resolve } = Promise.withResolvers<undefined>();
      server.ready = promise;
      await user.click(button('Dodaj v zbirko'));
      await user.click(button('Nazaj'));
      expect(await title('Preveri kovanec')).toBeVisible();
      server.offline = offline;
      resolve(undefined);
      if (offline) await toast('Brez interneta zbirke ni mogoče spremeniti.');
      else await waitFor(() => expect(localStorage.getItem('zbirka')).toContain('MC-2007-1'));
      expect(location.pathname).toBe('/preveri');
    },
  );

  test('ob dvomu ponudi kandidate, izbrani pa pelje do drugih', async () => {
    const { user } = await check(reply('?', '2022', 'program Erasmus'));
    expect(await screen.findByRole('heading', { name: 'Kateri je pravi?' })).toBeVisible();
    const count = screen.getAllByRole('listitem').length;
    expect(count).toBeGreaterThanOrEqual(19);
    await user.click(within(screen.getAllByRole('listitem')[0]).getByRole('link'));
    await user.click(await screen.findByRole('button', { name: 'Ni pravi kovanec?' }));
    await screen.findByRole('heading', { name: 'Kateri je pravi?' });
    expect(screen.getAllByRole('listitem')).toHaveLength(count - 1);
  });

  test.each([
    ['VRSTA: navaden\nDRŽAVA: SI', 'Navaden kovanec.'],
    ['VRSTA: skupna stran', 'To je skupna stran.'],
    ['VRSTA: spominski\nMOTIV: qwxzy', 'Tega kovanca ne najdem.'],
    ['', 'Najprej kopiraj Claudov odgovor.'],
  ])('sporočilo za %j', async (text, message) => {
    await check(text);
    expect(await screen.findByText(message)).toBeVisible();
  });

  test('ročno iskanje', async () => {
    const { user } = await renderApp({ path: '/preveri', owned: ['SI-2022-1'] });
    await user.type(screen.getByRole('textbox'), 'slovenija 2022');
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows.filter((row) => within(row).queryByText('Imaš'))).toHaveLength(1);
  });
});
