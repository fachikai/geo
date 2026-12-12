# 🌍 GeoLekcja

Interaktywna aplikacja do nauki geografii: klikasz po **prawdziwej mapie OpenStreetMap**,
gdzie znajduje się wskazane miejsce. Działa na dowolny region świata – Polska, Europa, cały glob.

▶ **[Zagraj online](https://fachikai.github.io/geo/)** (po włączeniu GitHub Pages)

## Funkcje

### Quizy
- **Wbudowany quiz „Na kartkówce – mapa Polski"** – 43 miejsca z notatek szkolnych: wyspy, półwyspy,
  zatoki, pojezierza, niziny, wyżyny, kotliny, góry i 14 rzek (z osobnym treningiem każdej kategorii).
- **Własne quizy** – twórz, edytuj, kopiuj i usuwaj; zapisują się w przeglądarce (localStorage).
- Pasek postępu, licznik serii 🔥, statystyki trafień, ekran wyników z oceną i listą „do powtórki".
- **Fiszki z powtórkami** – najpierw przypomnij sobie położenie bez podpowiedzi, potem odkryj
  punkt lub przebieg rzeki oraz krótką wskazówkę. „Pamiętałem(-am)” planuje kolejne powtórzenie
  za 1, 3, 7, 14 i 30 dni; sesja domyślnie pokazuje karty zaplanowane na dziś, a trudne fiszki
  wracają na początek kolejnej sesji. Możesz też włączyć pełną powtórkę.
- **Sprawdź się** – lokalizuj miejsca na mapie, rozpoznawaj oznaczenia albo wpisuj nazwy;
  limit czasu, wyniki i błędy są zapisywane lokalnie, a błędne odpowiedzi można od razu powtórzyć.
- Postęp nauki zapisuje się na tym urządzeniu i nie wymaga konta.

### Tworzenie quizów (edytor)
- **Kliknij mapę** – dodaj dowolne miejsce, ustaw nazwę, kategorię i tolerancję kliknięcia (5–150 km).
- **Szukaj w OpenStreetMap** – wyszukiwarka Nominatim: wpisz nazwę miejsca i dodaj je jednym kliknięciem.
- **Generuj z OSM** – Overpass API pobiera gotowe zestawy z widocznego obszaru mapy:
  miasta, wsie, szczyty górskie, rzeki (z geometrią!), jeziora, lasy, stolice państw.

### Udostępnianie quizów
- **🔗 Link** – quiz jest pakowany (gzip) do adresu URL; odbiorca po otwarciu linku
  ma quiz automatycznie dodany. Bez serwera, bez kont.
- **📋 Kod** – wklejenie kodu quizu ręcznie (gdy komunikator skróci link).
- **⬇⬆ Eksport / import JSON** – kopia zapasowa wszystkich quizów.
- **🗺️ Repozytorium map** – publiczny katalog map z repozytorium GitHub; mapy można
  przeszukiwać i dodawać do własnych quizów. Własną mapę wyeksportujesz przyciskiem
  „📦 Repo” na karcie quizu i możesz zgłosić ją przez pull request.

### Dodawanie map do repozytorium
1. Wyeksportuj mapę przyciskiem „📦 Repo” na jej karcie.
2. Dodaj plik JSON do `public/maps/` i dopisz jego nazwę oraz unikalne `id` do tablicy
   `maps` w `public/maps/index.json`.
3. Otwórz pull request. Po jego scaleniu mapa pojawi się w katalogu dla wszystkich.

Plik mapy zawiera `name`, `icon`, `description`, `creator` i niepustą tablicę `features`.
Udostępnianie linkiem nadal działa od razu; repozytorium jest kuratorowane przez pull requesty,
nie wymaga kont użytkowników ani przechowywania tokenów w aplikacji.

### Style mapy
| Styl | Zastosowanie |
|---|---|
| 🌍 Standardowa (OSM) | uniwersalna |
| 🛰️ Satelita | zobacz teren z lotu ptaka |
| ⛰️ Wysokościowa (OpenTopoMap) | ukształtowanie terenu, wysokość |
| 🌿 Fizyczna | roślinność i formy fizycznogeograficzne |
| 🖤 Testowa (tylko rzeki i granice) | bez dróg ani nazw miejsc; rzeki i granice z OpenFreeMap |

## Uruchomienie lokalnie
```bash
npm install
npm run dev        # serwer deweloperski na http://localhost:5173
npm run build      # produkcyjny build do dist/
npm run preview    # podgląd builda
```

## Wdrożenie (GitHub Pages)
Po każdym pushu do `main` workflow `.github/workflows/deploy.yml` buduje projekt
(`npm ci` → `npm run build`) i publikuje katalog `dist/` przez GitHub Actions.
Wymagane jednorazowo: *Settings → Pages → Source: **GitHub Actions***.

## Technologia
[Vite](https://vitejs.dev) + czysty JS (moduły ES) + [Leaflet](https://leafletjs.com) + [qrcode](https://www.npmjs.com/package/qrcode).
Progressive Web App (manifest + wersjonowany service worker – działa offline po pierwszym
uruchomieniu i pobiera nową wersję aplikacji z pominięciem poprzedniego cache).
Dane geograficzne: [OpenStreetMap](https://www.openstreetmap.org/copyright) (Nominatim, Overpass API),
kafle Esri/OpenTopoMap/OpenStreetMap oraz wektorowe dane OpenFreeMap.

## Źródło wbudowanego quizu
Miejsca pochodzą z notatek ucznia do kartkówki z mapy Polski (2 listopada):
Karkonosze (Śnieżka 1603 m n.p.m., zręby – płaskie szczyty), Góry Stołowe (Szczeliniec Wielki),
2 wyspy (Uznam, Wolin), 2 półwyspy (Helska, Wiślana), zatoki i zalewy, pojezierza, niziny,
wyżyny, kotlina sandomierska oraz 14 rzek.
