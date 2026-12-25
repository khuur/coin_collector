# Kovanci

Claude v pogovoru prebere spominski kovanec za 2 € s slike, aplikacija pa pove, ali ga že imaš. Strani: Moja zbirka, Preveri, Manjkajo mi.

## Ključ

Gesla na strežniku ni. Na vsaki napravi enkrat vpišeš ključ (vsaj 6 znakov): isti ključ odpre isto zbirko, nov ključ začne prazno.
Ključ deluje kot geslo, zato naj ga poznaš samo ti. Shranjena je le njegova zgoščena vrednost, zato pozabljenega ključa ni mogoče obnoviti.

## Objava na Netlifyju

Netlify vsebnikov Docker ne poganja. To kodo zažene neposredno, zato Dockerja tam ne potrebuješ.

1. Naloži mapo v zaseben repozitorij na GitHubu.
2. Na Netlifyju izberi **Add new project** in ta repozitorij. Nastavitve prebere iz `netlify.toml`.
3. V nastavitvah domen dodaj `kovanci.bleiweis.si` in `coins.bleiweis.si`. Pri ponudniku domene nastavi zapis CNAME na naslov `*.netlify.app`, ki ga pokaže Netlify. Certifikat HTTPS uredi Netlify sam.

Povlečenje mape v Netlify (drag and drop) ni dovolj, ker aplikacija uporablja strežniško funkcijo.
Zbirka se shrani v Netlify Blobs in ostane tudi po novi objavi.

## Docker (doma ali na svojem strežniku)

    docker compose up -d --build

Odpri http://localhost:8080. Zbirka je v nosilcu `zbirka` in je ločena od tiste na Netlifyju.
Za javno uporabo postavi pred vsebnik HTTPS (na primer Caddy).

## Prepoznavanje

Brez plačljivega API-ja, zato ni dodatnih stroškov:

Enkrat: na strani Preveri odpri »Prva nastavitev pogovora s Claudom«, kopiraj navodilo v nov pogovor in ga označi z zvezdico.

Nato za vsak kovanec:

1. V ta pogovor pošlji eno sliko, brez besedila.
2. Claudov odgovor (vrsta, država, leto, motiv, napisi) kopiraj in prilepi v aplikacijo.
3. Aplikacija ga primerja s katalogom. Če ni prepričana, izbereš ti.

Navodilo in primerjava sta v `public/match.js`.

## Moje slike

`public/enhance.js` v brskalniku poišče kovanec, ga obreže, popravi barvo (po srebrnem obroču) in svetlobo ter izostri. Pred shranjevanjem izbereš izboljšano ali izvirno sliko, jo premakneš in povečaš v krogu, poravnaš z originalom ter zavrtiš (1°, 15°, 45°). Shranjeno popraviš z gumbom Uredi na strani kovanca.
Shrani se do 2000 × 2000 pik v ločen zapis, v zbirki pa je le sličica 240 × 240.

## Katalog

`scripts/catalog.txt` ima 623 kovancev od 2004 do 2026. Nove dodaj na konec leta in zaženi `npm run catalog`.
Viri: strani ECB po letih (2004-2025) in zwei-euro.com (2026). Naklade so uradno napovedane količine, pri skupnih izdajah in delu leta 2026 manjkajo. Seznam je bil prebran samodejno, zato je kakšna napaka mogoča.
Uradne slike v `public/official` so s strani ECB (vir: Evropska centralna banka), pomanjšane. Za 22 kovancev (VA-2024-2, VA-2025-1 do 3, MC-2025-2 in 17 iz leta 2026) jih ECB še ni objavila. Aplikacija jih na seznamih ne omenja, dokler jih nimaš. Novo sliko shraniš kot `<oznaka>.webp` (320 px, za sezname) in `big/<oznaka>.webp` (640 px, za stran kovanca) in zaženeš `npm run catalog`.
Mejo za »redek« (pod 900.000) in »zelo redek« (do 150.000) spremeniš na vrhu `public/app.js`.

Opisi in datumi izdaje v `public/info/<leto>.json` so s slovenskih strani ECB (dva opisa iz leta 2025 sta prevedena iz angleščine). Pri 17 kovancih iz leta 2026 jih še ni.

## Vrednost

`public/value.js` oceni razpon za nerabljen kovanec po nakladi in državi. To je naša ocena, ne cenik. Ceniki na spletu prepovedujejo objavo svojih cen, zato stran kovanca do njih samo povezuje.

## Preizkus

    npm install && npm test
