# Sjekkliste for tilgjengelighet

Gå gjennom listen når en visning i `frontend` er ny eller endret. Komponenttestene dekker labels, feilmeldinger og fokus, men ikke hvordan siden ser ut eller blir lest opp.

Sist gjennomgått: 2026-12-24, i Chrome. Delen om skjermleser er ikke utført ennå.

## Visninger

- Forsiden (`/`)
- Søknadsskjema (`/soknad`), også med feil og kvittering
- Saksliste (`/saker`), også med filter, flere sider og tom liste
- Saksdetalj (`/saker/:id`), også med feil og ferdig behandlet sak
- Sak eller side som ikke finnes

## Tastatur

- [x] Første tabulatorstopp er «Hopp til hovedinnholdet», og lenken flytter fokus til innholdet
- [x] Alt som kan klikkes, kan nås med Tab og brukes med Enter eller mellomrom
- [x] Rekkefølgen følger siden ovenfra og ned, og fokus setter seg ikke fast
- [x] Det er alltid synlig hvor fokus er

## Fokus

- [x] Ny side: fokus går til overskriften
- [x] Nytt filter: fokus blir på filteret
- [x] Ugyldig skjema: fokus går til første felt med feil
- [x] Innsendt søknad eller endret status: fokus går til overskriften, ikke tilbake til toppen av siden
- [x] Tilbakeknappen går til samme sted i sakslisten

## Innhold og utseende

- [x] Hver side har én `h1`, ingen nivåer er hoppet over, og fanen har en egen tittel
- [x] Kontrollen med axe gir ingen brudd, heller ikke på kontrast
- [x] Siden kan brukes på 320 piksler bredde. Bare tabellen ruller sidelengs.
- [x] Feil er forklart med tekst, ikke bare med farge

## Skjermleser

Bruk VoiceOver på Mac (Cmd + F5) med Safari.

- [ ] Ny side: overskriften leses opp
- [ ] Skjemafelt: label, hint og feil leses opp sammen
- [ ] Filter og sidebytte: «Viser 1–20 av 45 saker» leses opp én gang
- [ ] Endret status, lagret notat og feil leses opp én gang
- [ ] Tabellen leses med kolonnenavn
