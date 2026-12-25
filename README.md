# Kovanci

Slikaš spominski kovanec za 2 € in izveš, ali ga že imaš. Strani: Slikaj, Moja zbirka, Manjkajo mi.

## Objava na Netlifyju

Netlify vsebnikov Docker ne poganja. To kodo zažene neposredno, zato Dockerja tam ne potrebuješ.

1. Naloži mapo v zaseben repozitorij na GitHubu.
2. Na Netlifyju izberi **Add new project** in ta repozitorij. Nastavitve prebere iz `netlify.toml`.
3. Med spremenljivke okolja (Environment variables) dodaj:
   - `APP_PASSWORD`: tvoje geslo, vsaj 12 znakov
   - `ANTHROPIC_API_KEY`: ključ s platform.claude.com, za prepoznavanje slik
4. Sproži novo objavo, da se spremenljivki upoštevata.
5. V nastavitvah domen dodaj `kovanci.bleiweis.si`. Pri ponudniku domene nastavi zapis CNAME na naslov `*.netlify.app`, ki ga pokaže Netlify. Certifikat HTTPS uredi Netlify sam.

Povlečenje mape v Netlify (drag and drop) ni dovolj, ker aplikacija uporablja strežniško funkcijo.
Zbirka se shrani v Netlify Blobs in ostane tudi po novi objavi.

## Docker (doma ali na svojem strežniku)

    cp .env.example .env     # izpolni geslo in ključ
    docker compose up -d --build

Odpri http://localhost:8080. Zbirka je v nosilcu `zbirka` in je ločena od tiste na Netlifyju.
Za javno uporabo postavi pred vsebnik HTTPS (na primer Caddy).

## Prepoznavanje

Privzeti model je `claude-sonnet-5-6`; zamenjaš ga s spremenljivko `ANTHROPIC_MODEL`. Model lahko izbira samo med kovanci iz kataloga. Če ni prepričan, izbereš ti.
Brez ključa deluje vse razen slikanja.

## Katalog

`scripts/catalog.txt` ima 623 kovancev od 2004 do 2026. Nove dodaj na konec leta in zaženi `npm run catalog`.
Viri: strani ECB po letih (2004-2025) in zwei-euro.com (2026). Naklade so uradno napovedane količine, pri letu 2026 in skupnih izdajah večinoma manjkajo. Seznam je bil prebran samodejno, zato je kakšna napaka mogoča.
Mejo za »redek« (pod 900.000) in »zelo redek« (do 150.000) spremeniš na vrhu `public/app.js`.

## Preizkus

    npm install && npm test
