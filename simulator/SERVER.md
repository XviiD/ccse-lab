# Flytta studieportalen till en Linuxserver

Portalen är för en person. Caddy sköter HTTPS och HTTP Basic-inloggning för hela sajten, inklusive API och statiska filer. Användarnamnet är **anton**. Alla som får lösenordet kan läsa och ändra samma resultat. Använd ett långt, unikt lösenord och undvik delade webbläsarprofiler eftersom webbläsaren kan komma ihåg inloggningen.

Django körs via Gunicorn och WhiteNoise på ett internt Docker-nät. Den namngivna volymen `history` innehåller SQLite-databasen med inlämnade prov och felsvarslistor. CCSE och CCES behåller sina separata tabeller. Pågående prov, anteckningar och träningspass ligger i webbläsaren och följer inte med till en ny adress.

## 1. Förbered servern

- Installera Docker Engine med Compose v2, Python 3, Git och ange läsbehörighet för det privata repot, exempelvis med en skrivskyddad deploy-nyckel.
- Använd ett eget DNS-namn, exempelvis `study.example.org`. Peka A-posten mot din publika IP. Lägg bara till AAAA om IPv6 fungerar hela vägen och omfattas av brandväggsreglerna.
- Frigör TCP 80 och 443 för Caddy. Om en annan proxy redan använder dem behöver du anpassa upplägget innan start. Vid NAT vidarebefordrar du dessa portar till servern. Öppna aldrig 8000 mot internet.
- Caddy behöver nås för certifikatutfärdande och förnyelse. Om brandväggen bara tillåter utvalda källor kan vanlig HTTP- eller TLS-validering misslyckas. Då kan du behöva DNS-validering eller använda en befintlig proxy. Kontrollera även att du har en nåbar publik adress.
- Styr åtkomsten i din yttre brandvägg. Docker-publicerade portar kan kringgå lokala UFW-regler. Verifiera reglerna från ett externt nät, även över IPv6 om du använder det.

Se [Caddys HTTPS-krav](https://caddyserver.com/docs/automatic-https), [inloggningen](https://caddyserver.com/docs/caddyfile/directives/basic_auth) och [Docker och brandväggar](https://docs.docker.com/engine/network/packet-filtering-firewalls/).

## 2. Ta en kopia på den gamla datorn

Avsluta pågående prov. Öppna din gamla portal i den vanliga webbläsaren och kontrollera historiken så att eventuell äldre lokal historik har lästs in. Stoppa sedan utvecklingsservern. Behåll originalfilen tills flytten är verifierad.

Använd `history_db.py` från den nya versionen i samma mapp som din befintliga `db.sqlite3`. Du kan kopiera bara skriptet till den gamla simulator-mappen. Det använder endast Pythons standardbibliotek. På Windows kan du använda `py` i stället för `python`.

```sh
python history_db.py snapshot flytt.sqlite3
scp flytt.sqlite3 användare@server:~/flytt.sqlite3
```

Anteckna antalet prov och felsvar som visas. Kommandot använder SQLite-backup, kontrollerar kopian och vägrar ersätta en befintlig målfil. Överför den via en betrodd SSH-anslutning. Lägg aldrig kopian i Git.

## 3. Bygg på Linuxservern

Kör från hemkatalogen. Byt ut exemplen för domän, server och SSH-användare mot dina egna. När ändringen är mergad kan du utelämna `--branch deploy/linux-compose`.

```sh
git clone --branch deploy/linux-compose git@github.com:XviiD/ccse-lab.git
cd ccse-lab/simulator
python3 setup_server.py
docker compose config --quiet
docker compose build --pull
```

Skriptet frågar efter DNS-namnet utan https:// och ett lösenord för anton. Det skapar en privat `.env` med domän, slumpad Django-nyckel och bcrypt-hash. Spara filen skyddat och utanför Git. För lösenordsbyte flyttar du först befintlig `.env` till en skyddad reservkopia, kör skriptet igen med samma domän och kör `docker compose up -d`. Detta byter även Django-nyckeln.

## 4. Importera före första start

**Kör importen innan du kör `docker compose up`.** Kontrollera att antalen matchar kopian. Avbryt om importen rapporterar ett fel. Om du vill börja med tom historik kan du hoppa över importkommandot.

```sh
docker compose run --rm -T --no-deps app python history_db.py import < ~/flytt.sqlite3
```

Importen kontrollerar filen och skapar databasen bara om den saknas. Om du redan startat med en tom databas, följ avsnittet om återställning till ett nytt projektnamn. Importen sammanfogar aldrig två databaser.

```sh
docker compose up -d --wait
docker compose ps
docker compose exec -T app python history_db.py check
docker compose logs --tail 50 proxy
```

Vid start kör appen migreringar automatiskt, även för äldre databaser med bara CCSE. Kontrollera att webbläsaren får ett giltigt certifikat innan du anger lösenordet. Öppna `https://study.example.org/` för CCSE och `https://study.example.org/cces/` för CCES. Kontrollera **Exam History** och **Targeted Practice → Previously incorrect only** för båda. Testa även från mobilen på mobilnätet.

## 5. Säkerhetskopiera och uppdatera

Kör från `simulator/` medan appen är igång. Kommandot skapar en konsekvent SQLite-kopia medan portalen är i drift.

```sh
umask 077
mkdir -p backups
file="backups/study-$(date -u +%Y%m%dT%H%M%SZ).sqlite3"
docker compose exec -T app python history_db.py backup > "$file" && python3 history_db.py check "$file"
```

Kontrollera utfallet och kopiera regelbundet verifierade säkerhetskopior till separat skyddad lagring. Volymen överlever containerbyten. **Undvik `docker compose down -v`** eftersom det tar bort projektets volymer, inklusive historik och certifikat. Behåll projektnamnet vid uppdateringar.

Efter backup, när ändringen finns på main, kan du köra följande.

```sh
git fetch origin
git switch main
git pull --ff-only origin main
docker compose pull proxy
docker compose up -d --build --wait
docker compose exec -T app python history_db.py check
```

## Återställ utan att skriva över den gamla volymen

Ta en backup av eventuell ny historik först. Välj ett **oanvänt** projektnamn. Detta skapar separata volymer även för Caddy, som då behöver hämta certifikat på nytt. Kör ett kommando i taget och stoppa vid fel.

```sh
docker compose down
export COMPOSE_PROJECT_NAME=checkpoint-recovery
docker compose build
docker compose run --rm -T --no-deps app python history_db.py import < ~/flytt.sqlite3
docker compose up -d --wait
docker compose exec -T app python history_db.py check
```

Byt ut filnamnet mot den kopia du återställer. Vid lyckad kontroll, sätt `COMPOSE_PROJECT_NAME=checkpoint-recovery` i `.env` så följande sessioner använder samma projekt. För återgång innan du sparat namnet, kör `docker compose down`, sedan `unset COMPOSE_PROJECT_NAME` och `docker compose up -d`. Den gamla volymen finns kvar.
