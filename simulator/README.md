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

Django levererar sidan. JavaScript sköter rättning och sparar senaste försöket i localStorage för samma webbläsare och adress. Använd en flik och tillåt lokal lagring. Klockan fortsätter när fliken stängs. Om tiden går ut medan appen är stängd visas resultatet när du öppnar den igen. Nytt prov raderar föregående resultat.

## Frågebank

Redigera static/questions.js mellan prov. Lägg korrekta alternativ först och ange hur många de är. Gränssnittet förutsätter fyra alternativ och ett eller två rätta svar. Vid ändring av antalet frågor behöver du även uppdatera provstorlekarna i static/app.js.

Egna övningsfrågor. Innehåll, täckning, tider och poänggräns är inte officiella eller validerade mot provplanen. Kontrollera versionsspecifika detaljer i [Check Points dokumentation](https://sc1.checkpoint.com/documents/R82/). Facit finns i klientkoden och appen är avsedd för självstudier.
