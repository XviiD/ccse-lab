# CCSE R82 – lokalt övningsprov

Packa upp zip-filen och öppna en terminal i mappen med manage.py. Använd Python 3.10–3.14 och internet vid första installationen. Testat med Python 3.12 och Chromium.

## Windows (PowerShell)

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py runserver
```

## macOS och Linux

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py runserver
```

Öppna [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Stoppa med Ctrl+C. Nästa gång räcker sista kommandot. Kör endast lokalt på loopback med Djangos utvecklingsserver.

## Så fungerar provet

Standardprovet använder alla 20 frågor. Kortprovet väljer fem slumpmässigt. Frågorna och svarsalternativen blandas vid varje start. Du har 90 sekunder per fråga i en gemensam tidspott. Ett exakt rätt svar ger en poäng. Felaktiga och ofullständiga svar ger noll poäng.

Django levererar sidan. JavaScript sköter rättning och sparar senaste försöket i localStorage för samma webbläsare och adress. Använd en flik och tillåt lokal lagring. Klockan fortsätter när fliken stängs. Om tiden går ut medan appen är stängd visas resultatet när du öppnar den igen. Vid ett nytt prov försvinner föregående detaljfacit. Exam History behåller sammanfattningar per prov och ämne tills du rensar webbplatsdata. Välj ett försök eller alla försök. Statistiken räknar varje fråga en gång per försök och inkluderar ofullständiga svar som fel. Det svagaste ämnet under 70 procent med minst fem frågor rekommenderas för övning. Strecket i stapeln visar 70 procent.

## Frågebank

Redigera static/questions.js mellan prov. Byt lagringsnyckeln i static/app.js när du ändrar frågornas ordning eller facit. Lägg korrekta alternativ först och ange hur många de är. Gränssnittet förutsätter fyra alternativ och ett eller två rätta svar. Vid ändring av antalet frågor behöver du även uppdatera provstorlekarna i static/app.js.

De 200 engelska frågorna är egna övningar inom de sju områdena i [Check Points CCSE Exam Prep Guide för 156-315.82](https://www.checkpoint.com/downloads/training/CCSE-Exam-Prep-Guide.pdf). Guiden anger 100 frågor, 90 minuters ordinarie provtid och 70 procent för godkänt. Ämnesfördelning, svårighetsgrad och rättning är våra egna. Inga officiella provfrågor ingår. Se även [R82 Scalable Platforms Administration Guide](https://sc1.checkpoint.com/documents/R82/WebAdminGuides/EN/CP_R82_ScalablePlatforms_AdminGuide/Default.htm) för ElasticXL.

Gränssnittet är på engelska. Under provet visar Help kortkommandon och instruktioner för granskning. Den nya engelska banken använder en ny lagringsnyckel, så tidigare svenska prov återupptas inte. Facit finns i klientkoden. Appen är avsedd för självstudier.

Kör `python check_bank.py` för att kontrollera frågebankens struktur och upptäcka dubbletter.

## Targeted Practice

Välj ett eller flera ämnen, eller lämna alla omarkerade för hela banken. Kombinera med **Previously incorrect only** för att repetera fel. Välj upp till 5, 10 eller 20 frågor eller alla matchande. Övningen är utan tidtagning. Check Answer visar facit och förklaring. Omladdning återupptar övningen.

Felaktiga svar från inlämnade prov och rättade övningsfrågor sparas i samma webbläsare. Ett senare korrekt svar tar bort frågan. Helt obesvarade frågor påverkar inte listan. Äldre summeringar saknar frågedetaljer, men ett kvarvarande detaljresultat läses in vid uppdateringen. Övningar påverkar inte provhistoriken. Listan identifierar frågorna via frågetexten. Avsluta pågående övning innan frågebanken ändras.
