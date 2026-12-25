# Saksgang

Saksgang er et søknads- og saksbehandlingssystem for tilskudd. En innbygger søker om tilskudd på vegne av en organisasjon, og en saksbehandler behandler søknaden fra mottak til vedtak.

[![case-api](https://github.com/NikolaVetnic/saksgang/actions/workflows/case-api.yml/badge.svg)](https://github.com/NikolaVetnic/saksgang/actions/workflows/case-api.yml) [![frontend](https://github.com/NikolaVetnic/saksgang/actions/workflows/frontend.yml/badge.svg)](https://github.com/NikolaVetnic/saksgang/actions/workflows/frontend.yml) [![e2e](https://github.com/NikolaVetnic/saksgang/actions/workflows/e2e.yml/badge.svg)](https://github.com/NikolaVetnic/saksgang/actions/workflows/e2e.yml)

## Hvorfor

Prosjektet viser hvordan et lite, men realistisk fagsystem for offentlig sektor kan bygges med stacken som er vanlig der: Spring Boot, Java og Kotlin, React og TypeScript, PostgreSQL, Kafka, Maven, Jenkins og OpenShift. Hovedvekten ligger på lesbar kode, tydelige arkitekturvalg og testautomasjon, ikke på mengden funksjonalitet.

Domenet er bevisst enkelt:

- En søknad gjelder en organisasjon med gyldig organisasjonsnummer. Navnet hentes fra Enhetsregisteret, slik at søkeren ikke kan skrive det feil.
- En saksbehandler flytter søknaden gjennom en fast saksgang og skriver notater underveis.
- Hver statusendring lagres med begrunnelse.

```
RECEIVED → IN_REVIEW → APPROVED
                     → REJECTED
```

## Status

| Fase | Innhold | Status |
|---|---|---|
| 1 | `case-api`: REST-API i Java og Spring Boot med PostgreSQL, integrasjon mot Enhetsregisteret og tester | Ferdig |
| 2 | `frontend`: søknadsskjema, saksliste og saksdetalj i React, TypeScript og Redux Toolkit, med ende-til-ende-tester | Ferdig |
| 3 | Kafka og `notification` (Kotlin), med outbox-mønster | Planlagt |
| 4 | Jenkins, Nexus og OpenShift | Planlagt |
| 5 | Observerbarhet med Prometheus, Grafana og Splunk | Planlagt |

## Arkitektur

```mermaid
flowchart LR
    user["Søker og saksbehandler<br/>i nettleseren"]
    subgraph frontend["frontend (React)"]
        direction TB
        views["Visninger<br/>søknadsskjema, saksliste, saksdetalj"]
        rtk["RTK Query<br/>API-kall, cache, feiltolkning"]
        views --> rtk
    end
    subgraph caseapi["case-api (Spring Boot)"]
        direction TB
        web["Controllere<br/>validering, Problem Details, ETag"]
        service["Tjenester<br/>transaksjoner og regler"]
        domain["Domene<br/>GrantApplication og tilstandsmaskin"]
        jpa["Spring Data JPA"]
        jdbc["JdbcClient<br/>statistikk i SQL"]
        registry["OrganizationRegistry"]
        web --> service --> domain
        service --> jpa
        service --> jdbc
        service --> registry
    end
    db[("PostgreSQL<br/>Flyway-migreringer")]
    brreg["Enhetsregisteret<br/>data.brreg.no"]
    kafka[["Kafka (fase 3)"]]
    notification["notification (fase 3)"]

    user --> views
    rtk -->|"REST/JSON<br/>/api gjennom Vite-proxyen"| web
    jpa --> db
    jdbc --> db
    registry -->|REST/JSON| brreg
    caseapi -.-> kafka -.-> notification
```

**`case-api`** er delt inn etter feature (`grantapplication`, `organization`, `statistics`), med controller, service og repository inne i hver feature. Domenet vet ingenting om HTTP. Feil blir til statuskoder ett sted, i `ApiExceptionHandler`.

**`frontend`** er også delt inn etter feature. Det som er felles, som ruting, layout og API-klient, ligger i `src/app`. Data fra API-et ligger i RTK Query, og tilstanden i skjemaene ligger i komponentene. Hvilke statuser en sak kan få, kommer fra API-et, så saksgangen er definert bare ett sted. Statistikken har foreløpig ingen egen visning.

Fase 2 er bevisst uten innlogging, og alle kan derfor bruke alle visningene. [ADR 0007](docs/adr/0007-ingen-autentisering-i-fase-2.md) forklarer valget og hvordan innlogging kan legges til.

Viktige valg er dokumentert som ADR-er i [`docs/adr`](docs/adr):

| ADR | Beslutning |
|---|---|
| [0001](docs/adr/0001-monorepo-og-maven.md) | Monorepo og Maven |
| [0002](docs/adr/0002-flyway-og-eksplisitt-sql.md) | Flyway for skjemaet, JPA for CRUD og eksplisitt SQL for rapporter |
| [0003](docs/adr/0003-engelsk-i-kode-database-og-api.md) | Engelsk i kode, database og API |
| [0004](docs/adr/0004-feature-og-lag.md) | Inndeling etter feature med lag, ikke vertical slices |
| [0005](docs/adr/0005-problem-details-og-feilkoder.md) | Problem Details og feilkoder |
| [0006](docs/adr/0006-optimistisk-laasing-med-etag.md) | Optimistisk låsing med ETag og `If-Match` |
| [0007](docs/adr/0007-ingen-autentisering-i-fase-2.md) | Ingen autentisering i fase 2 |
| [0008](docs/adr/0008-vite-proxy-rtk-query-og-react-router.md) | Vite-proxy, RTK Query og React Router |

## API

| Metode | Sti | Beskrivelse |
|---|---|---|
| `POST` | `/api/grant-applications` | Send inn søknad. Organisasjonsnavnet hentes fra Enhetsregisteret. |
| `GET` | `/api/grant-applications?status=&page=&size=&sort=` | List søknader med filter og paginering |
| `GET` | `/api/grant-applications/{id}` | Hent én søknad med statushistorikk, notater og tillatte neste statuser (`allowedNextStatuses`). Svaret har `ETag`. |
| `POST` | `/api/grant-applications/{id}/status` | Endre status med begrunnelse. Krever `If-Match`. |
| `POST` | `/api/grant-applications/{id}/notes` | Legg til saksnotat |
| `GET` | `/api/statistics` | Antall søknader og sum av beløp per status |

Alle svar har `Cache-Control: no-store`, så personopplysninger ikke lagres i HTTP-cacher og nye notater alltid kommer med ([ADR 0006](docs/adr/0006-optimistisk-laasing-med-etag.md)).

Feil returneres som [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457):

| Status | Når |
|---|---|
| 400 | Ugyldig forespørsel. Feltfeilene står i `errors`. |
| 404 | Søknaden finnes ikke |
| 409 | Ugyldig statusovergang. Gjeldende og tillatte statuser er med i svaret. |
| 412 | Søknaden er endret siden klienten hentet den |
| 422 | Organisasjonen er ukjent eller slettet i Enhetsregisteret |
| 428 | `If-Match` mangler ved statusendring |
| 503 | Enhetsregisteret svarer ikke |

Et eksempel, fra innsending til behandling:

```bash
# Send inn en søknad
curl -i -X POST localhost:8080/api/grant-applications \
  -H 'Content-Type: application/json' \
  -d '{"organizationNumber":"974760673","applicantName":"Ola Nordmann",
       "applicantEmail":"ola.nordmann@example.com","amount":25000,
       "purpose":"Nye drakter til barnelaget"}'
# → 201 Created, ETag: "0"

# Ta søknaden til behandling, basert på versjonen du har sett
curl -i -X POST localhost:8080/api/grant-applications/<id>/status \
  -H 'Content-Type: application/json' -H 'If-Match: "0"' \
  -d '{"status":"IN_REVIEW","reason":"Tildelt saksbehandler"}'
# → 200 OK, ETag: "1"
```

Når appen kjører, finnes OpenAPI-dokumentasjonen på <http://localhost:8080/swagger-ui.html>.

## Kjøre lokalt

Du trenger JDK 25, Node 24 og Docker. Maven trenger du ikke, fordi Maven Wrapper (`./mvnw`) følger med. Node-versjonen står i `frontend/.nvmrc`, så med nvm holder det med `nvm use` i den mappen.

Start databasen og `case-api`:

```bash
docker compose -f infra/docker-compose.yml up -d --wait
cd case-api
./mvnw spring-boot:run
```

Start `frontend` i en ny terminal:

```bash
cd frontend
npm ci
npm run dev
```

Åpne <http://localhost:5173>. Der kan du sende inn en søknad, for eksempel med organisasjonsnummer `974760673`, og behandle den fra sakslisten.

| Del | Adresse |
|---|---|
| `frontend` | <http://localhost:5173> |
| `case-api` | <http://localhost:8080> |
| PostgreSQL | `localhost:5432` |

`case-api` slår opp organisasjoner i det ekte Enhetsregisteret. Vite sender kall til `/api` videre fra `frontend` til `case-api`.

## Tester

```bash
cd case-api
./mvnw test      # enhets- og komponenttester (Surefire)
./mvnw verify    # alt, også integrasjonstestene (Failsafe)
```

```bash
cd frontend
npm test         # komponent- og API-klienttester (Vitest)
```

Testene i `case-api` trenger Docker, fordi PostgreSQL startes i Testcontainers. Ingen tester kaller det ekte Enhetsregisteret. Det simuleres med WireMock. Frontend-testene trenger ikke `case-api`, fordi kallene besvares av MSW.

| Nivå | Eksempler | Verktøy |
|---|---|---|
| Enhet | Tilstandsmaskinen, mod11-validering, tjenester med mocks, formatering i frontend | JUnit 5, AssertJ, Mockito, Vitest |
| Web | HTTP-kontrakt, validering, feilkoder | `@WebMvcTest`, `MockMvcTester` |
| Database | Repositories, SQL-spørringer, samtidige endringer | `@DataJpaTest`, `@SpringBootTest`, Testcontainers |
| Kontrakt | Klienten mot Enhetsregisteret | WireMock |
| Integrasjon | Hele API-flyten over ekte HTTP | `RestTestClient`, Testcontainers, WireMock |
| Komponent | Ruting, søknadsskjema, saksliste, saksdetalj og tastaturbruk i frontend | Vitest, React Testing Library, MSW |
| API-klient | Feiltolkning, `ETag` og cache i frontend | Vitest, MSW |
| Ende til ende | Innsending, saksbehandling og konflikt mellom to faner i en ekte nettleser | Playwright, WireMock |

Tilgjengeligheten i frontend kontrolleres manuelt etter [en sjekkliste](docs/tilgjengelighet.md).

GitHub Actions bygger og tester `case-api` og `frontend` hver for seg når de endres. Ende-til-ende-testene kjøres når en av dem eller `infra` endres. Jenkins tar over i fase 4.

### Ende-til-ende-tester

Testene går gjennom hele kjeden: nettleser, `frontend`, `case-api` og PostgreSQL. Bare Enhetsregisteret er simulert, med WireMock.

```bash
docker compose -f infra/docker-compose.yml up -d --wait postgres-e2e wiremock-e2e
cd frontend
npm ci
npx playwright install chromium   # første gang, og når Playwright oppdateres
npm run e2e
```

Playwright starter og stopper `case-api` og `frontend` selv, så du trenger også JDK 25. Testene har egne porter og en egen database, og kan kjøres mens utviklingsmiljøet er oppe. Dataene ligger i minnet og forsvinner når containerne fjernes:

```bash
docker compose -f infra/docker-compose.yml rm -sf postgres-e2e wiremock-e2e
```

Hvis en test feiler, ligger et spor av kjøringen i `frontend/test-results`. Det åpnes med `npx playwright show-trace <fil>`.

## Teknologi

- Java 25, Spring Boot 4, Maven
- Spring Web MVC, Spring Data JPA (Hibernate), `JdbcClient`, Bean Validation
- PostgreSQL 18, Flyway
- springdoc-openapi
- JUnit 5, AssertJ, Mockito, Testcontainers, WireMock
- TypeScript, React, Vite
- Redux Toolkit med RTK Query, React Router
- Vitest, React Testing Library, MSW, Playwright, ESLint, Prettier

## Repostruktur

```
.
├── case-api/            # REST-API i Java og Spring Boot (fase 1)
├── frontend/            # React og TypeScript (fase 2)
├── infra/
│   ├── docker-compose.yml
│   └── wiremock/        # simulert Enhetsregister for ende-til-ende-testene
├── docs/
│   ├── adr/             # arkitekturbeslutninger
│   ├── ki-bruk.md       # bruk av KI-verktøy i prosjektet
│   └── tilgjengelighet.md  # sjekkliste for frontend
└── .github/workflows/   # CI
```

`notification/` og infrastrukturen for Jenkins, OpenShift og observerbarhet kommer i senere faser.
