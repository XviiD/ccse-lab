# CCSE R82 och CCES R81.20 – lokala övningsprov

**Linuxserver med Docker Compose** · Följ [flyttguiden](SERVER.md) för HTTPS, lösenord och import av befintlig historik innan första start. Kommandona nedan gäller lokal körning.

Packa upp zip-filen och öppna en terminal i mappen med manage.py. Använd Python 3.10–3.14 och internet vid första installationen. Testat med Python 3.12 och Chromium.

## Windows (PowerShell)

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

## macOS och Linux

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver
```

Öppna [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Stoppa med Ctrl+C. Nästa gång räcker sista kommandot. Kör endast lokalt på loopback med Djangos utvecklingsserver.

## CCES R81.20 · Harmony Endpoint Specialist (156-536)

Uppgraderar du en befintlig installation? Stoppa utvecklingsservern, behåll `db.sqlite3`, kör `python manage.py migrate` i din aktiverade miljö och starta servern igen. Migreringen lägger till två CCES-tabeller. CCSE fortsätter på startsidan med sina befintliga tabeller och webbläsarnycklar.

Öppna [CCES](http://127.0.0.1:8000/cces/) eller välj **Switch to CCES R81.20** på startsidan. Banken har 200 egenformulerade engelska frågor i sju ämnen. Välj **Hard** eller **Expert** i **Targeted Practice** för svårare fall inom exempelvis felsökning, policyverifiering och Forensics. Vissa frågor har simulerade tabeller med händelser och inställningar. Full Exam (40 frågor på 60 minuter) och Practice Test (20 på 30 minuter) blandar alla ämnen. Quick Test drar fem frågor på 7 minuter och 30 sekunder. Antal, tider, nivåer och målet 70 procent är egna övningsinställningar.

Välj **Targeted Practice** för ämnesträning och **Previously incorrect only** för att repetera felsvar. **Exam History** visar bara den aktuella certifieringens resultat. Den som vill återgå till ett pågående prov kan öppna respektive adress i samma webbläsare.

[Check Points kurskatalog](https://www.checkpoint.com/resources/items/catalog-check-point-services-training) anger kurs och provnummer. Frågorna utgår från lokal hantering med SmartEndpoint. Facit länkar till sida och avsnitt i [Endpoint Security Administration Guide R81.20](https://sc1.checkpoint.com/documents/R81.20/SmartEndpoint_OLH/EN/CP_R81.20_Check_Point_Endpoint_Security_Server_AdminGuide.pdf) eller [Installation and Upgrade Guide R81.20](https://sc1.checkpoint.com/documents/R81.20/WebAdminGuides/EN/CP_R81.20_Installation_and_Upgrade_Guide/CP_R81.20_Installation_and_Upgrade_Guide.pdf). Sidnummer avser de utgåvor som användes när frågorna skrevs.

## Så fungerar CCSE-provet

Full Exam ger 100 frågor på 90 minuter. Hard Mode ger 50 frågor på 45 minuter, varav 30 Hard och 20 Expert. Practice Test ger 20 frågor på 30 minuter och Quick Test fem på 7,5 minuter. Ett exakt rätt svar ger en poäng. Felaktiga och ofullständiga svar ger noll poäng.

Django rättar inlämnade svar och sparar provhistorik, ämnespoäng och fellista i SQLite (db.sqlite3). Endast pågående prov och övningar autosparas i webbläsaren. Använd en flik och tillåt lokal lagring. Klockan fortsätter när fliken stängs. Om tiden går ut medan appen är stängd visas resultatet när du öppnar den igen. Detaljfacit visas tills du laddar om sidan eller startar ett nytt prov. Exam History behåller sammanfattningar per prov och ämne i databasen. Välj ett försök eller alla försök. Statistiken räknar varje fråga en gång per försök och inkluderar ofullständiga svar som fel. Det svagaste ämnet under 70 procent med minst fem frågor rekommenderas för övning. Strecket i stapeln visar 70 procent.

## Frågebank

Redigera static/questions.js mellan prov. Byt lagringsnyckeln i static/app.js när du ändrar frågornas ordning eller facit. Lägg korrekta alternativ först och ange hur många de är. Gränssnittet förutsätter fyra alternativ och ett eller två rätta svar. Vid ändring av antalet frågor behöver du även uppdatera provstorlekarna i static/app.js.

De 600 ordinarie engelska frågorna är egna övningar inom de sju områdena i [Check Points CCSE Exam Prep Guide för 156-315.82](https://www.checkpoint.com/downloads/training/CCSE-Exam-Prep-Guide.pdf). Guiden anger 100 frågor, 90 minuters ordinarie provtid och 70 procent för godkänt. Ämnesfördelning, svårighetsgrad och rättning är våra egna. Inga officiella provfrågor ingår. Se även [R82 Scalable Platforms Administration Guide](https://sc1.checkpoint.com/documents/R82/WebAdminGuides/EN/CP_R82_ScalablePlatforms_AdminGuide/Default.htm) för ElasticXL.

Gränssnittet är på engelska. Under provet visar Help kortkommandon och instruktioner för granskning. Den nya engelska banken använder en ny lagringsnyckel, så tidigare svenska prov återupptas inte. Facit finns i klientkoden. Appen är avsedd för självstudier.

Kör `python check_bank.py` för att kontrollera frågebankens struktur och upptäcka dubbletter.

## Targeted Practice

Välj ett eller flera ämnen, eller lämna alla omarkerade för hela banken. Filtrera även efter svårighetsgrad. Kombinera med **Previously incorrect only** för att repetera fel. Välj upp till 5, 10 eller 20 frågor eller alla matchande. Övningen är utan tidtagning. Check Answer visar facit och förklaring. Omladdning återupptar övningen.

Felaktiga svar från inlämnade prov och rättade övningsfrågor sparas i databasen. Ett senare korrekt svar tar bort frågan. Helt obesvarade frågor påverkar inte listan. Äldre summeringar saknar frågedetaljer, men ett kvarvarande detaljresultat läses in vid uppdateringen. Övningar påverkar inte provhistoriken. Listan identifierar frågorna via frågetexten. Avsluta pågående övning innan frågebanken ändras.


## Uppdatering och säkerhetskopiering

Kör `python manage.py migrate` i simulator-mappen med aktiverad virtuell miljö före start. Öppna först appen i samma webbläsare på exakt samma adress och port som tidigare. Historik och fellista importeras automatiskt från localStorage och tas bort där efter lyckad import. Kontrollera Exam History och Targeted Practice. Ladda om andra öppna flikar för att läsa nya resultat.

Alla som använder samma lokala server delar data utan inloggning. Kör bara på loopback. Stoppa Django innan du kopierar `db.sqlite3` till en säker plats för backup. Databasen ignoreras av Git. Kör `python manage.py test progress` för databastester.

## Svårighetsgrad och källor

De ordinarie frågorna är indelade i Easy (100), Medium (250), Hard (200) och Expert (50). Nivåerna är uppskattningar. Full Exam drar 10 Easy, 40 Medium, 35 Hard och 15 Expert. De 300 scenariouppgifterna bygger på 75 simulerade underlag med flera varianter av samma typ av problem. Varje tidsbegränsat prov använder högst en fråga per underlag. CLI-utdrag är förenklade. Kapacitetsvärden och tidsfönster i exemplen är övningsdata. Facit visar en länk till en R82-guide och ett sökord eller avsnitt. Referenserna är läshänvisningar. Alla frågor har inte verifierats individuellt mot dokumentationen.

## Exam Readiness Score

Exam History visar ett övningsmått från 0 till 100. Det består av 70 procent medelresultat och 30 procent resultat i det svagaste testade ämnet på de senaste fem fullproven. För Study target met krävs fem fullprov i rad med minst 85 procent på varje samt minst 80 procent sammanlagt i vart och ett av de sju ämnena. Övriga lägen påverkar inte måttet. Poängen är ingen prognos för certifieringsprovet.

Kör `python check_bank.py`, `python manage.py test progress` och, om Node finns, `node study.test.js` från simulator-mappen.

## Maestro vs ElasticXL

Välj **Maestro vs ElasticXL** på startsidan för ett separat prov med 50 engelska frågor (30 Hard och 20 Expert) på 45 minuter. Frågorna blandas vid varje start och 35 rätt ger godkänt. Facit länkar till två relevanta avsnitt i Check Points R82 Scalable Platforms Administration Guide per fråga.

Du kan även välja ämnet i **Targeted Practice** och kombinera med **Previously incorrect only** för repetition utan tidtagning. De 50 frågorna ingår i den totala banken på 650 men hålls utanför de ordinarie provlägena. Resultaten visas separat i Exam History och påverkar inte Exam Readiness Score.
