# Splunk Admin Trainer 1.1.0

Prywatny trener SPLK-1003 w formie PWA (Progressive Web App). Interfejs po polsku, treść pytań w oryginale. Działa w przeglądarce oraz po dodaniu do ekranu początkowego iPhone'a. Nie wymaga backendu, konta w aplikacji ani zewnętrznych bibliotek.

## Aktualizacja z 1.0.0 do 1.1.0 — istniejące repozytorium

1. W działającej aplikacji otwórz **Dane → Eksportuj pełną kopię**. Zachowaj plik lokalnie, poza repozytorium. Zamknij pozostałe karty z aplikacją, aby starsza karta nie nadpisała postępów.
2. Rozpakuj `SPLUNK-ADMIN-TRAINER-UPDATE-v1.1.0.zip`. Paczka aktualizacyjna zawiera tylko sześć zmienionych plików: `index.html`, `app.js`, `core.js`, `style.css`, `sw.js` i `README.md`.
3. W istniejącym repozytorium wybierz **Add file → Upload files**. Przeciągnij wszystkie sześć plików do głównego katalogu (gałąź `main`), zatwierdź jednym commitem, np. `Update Splunk Admin Trainer to v1.1.0`. Nie usuwaj pozostałych plików, w szczególności `manifest.webmanifest`, `icons/` i `.nojekyll`.
4. Gdy wdrożenie w zakładce Actions zakończy się powodzeniem, otwórz dotychczasowy adres w tym samym profilu przeglądarki. Odśwież stronę; jeśli starszy service worker nadal podaje wersję 1.0.0, zamknij wszystkie karty aplikacji, otwórz ją ponownie i odśwież. Na komputerze można także użyć Ctrl+F5. Nie czyść danych witryny ani IndexedDB.
5. W zakładce **Dane** u dołu strony sprawdź wersję `Splunk Admin Trainer 1.1.0`. Baza JSON, postępy, ulubione i sesja powinny pozostać bez zmian. Nie importuj bazy ponownie, jeśli jest już wczytana. Zaktualizowana aplikacja korzysta z tego samego identyfikatora bazy, adresu i schematu IndexedDB.
6. Sprawdź Classic Study, następnie interaktywny quiz, np. w pełnej bazie M001 i M002. Zakończ sesję i sprawdź możliwość powtórki oraz ponowne otwarcie aplikacji. Jeśli używasz iPhone'a, sprawdź również tryb offline po aktualizacji.

Nie publikuj prywatnej bazy ani kopii zapasowej. Nowa wersja zapisuje porównania niepunktowane od momentu aktualizacji; starszej historii takich prób nie można odtworzyć w całości. Ostatnią zachowaną sesję można nadal obejrzeć wraz z porównaniem z kluczem.

## 1. Pierwsze uruchomienie przez GitHub Pages (pełna instalacja)

1. Rozpakuj pełną paczkę aplikacji. Przy instalacji od zera użyj pierwotnej paczki v1.0.0, a następnie zastąp sześć plików wersją z paczki aktualizacyjnej v1.1.0.
2. Utwórz na GitHubie nowe repozytorium publiczne, np. `splunk-admin-trainer` (publiczne repozytorium umożliwia używanie GitHub Pages na planie Free).
3. Prześlij do **katalogu głównego repozytorium** rozpakowane pliki aplikacji: `index.html`, `style.css`, `core.js`, `app.js`, `manifest.webmanifest`, `sw.js`, katalog `icons/`, `.nojekyll` i opcjonalnie ten README. Nie przesyłaj ZIP-a jako jedynego pliku.
4. W repozytorium wybierz Settings > Pages. W sekcji Build and deployment ustaw Source: Deploy from a branch, Branch: main, Folder: / (root), następnie Save.
5. Po opublikowaniu GitHub pokaże adres HTTPS, zwykle `https://NAZWA-UZYTKOWNIKA.github.io/splunk-admin-trainer/`. Włącz Enforce HTTPS, jeśli jest dostępne i nie jest już włączone.

**NIE przesyłaj do repozytorium prywatnego JSON-a, materiałów szkoleniowych ani kopii zapasowych.** Publiczne są wyłącznie kod i ikony aplikacji. Baza pytań jest importowana z urządzenia i zapisywana lokalnie w IndexedDB. Aplikacja nie wysyła jej na serwer. Linki do dokumentacji otwierają strony zewnętrzne tylko po świadomym kliknięciu.

## 2. Instalacja na iPhonie

1. Zapisz osobno pobrany `SPLUNK-ADMIN-TRAINER-PRIVATE-BANK.json` w aplikacji Pliki (np. iCloud Drive lub Na moim iPhonie).
2. Otwórz adres HTTPS z GitHub Pages w Safari.
3. W Safari wybierz Udostępnij > Dodaj do ekranu początkowego. Jeśli iOS pokazuje opcję „Otwórz jako aplikację internetową”, pozostaw ją włączoną.
4. Uruchom Splunk Trainer z nowej ikony. Wybierz Importuj bazę JSON i wskaż plik z kroku 1. Najlepiej importować już w aplikacji z ikony, gdyż pamięć Safari i aplikacji z ekranu początkowego może być odseparowana.
5. Poczekaj na informację „Offline gotowy”. Zamknij aplikację, wyłącz Wi-Fi i transmisję danych, uruchom ją ponownie i sprawdź kilka pytań.

Na komputerze możesz używać tego samego adresu, ale zaimportuj bazę osobno. Postępy nie synchronizują się automatycznie między urządzeniami. Można je przenosić przez eksport i import JSON. Tryb offline wymaga udanego pierwszego uruchomienia online oraz zachowania pamięci przeglądarki.

## 3. Nauka i punktacja

- Classic Study: oryginalne pytanie, nieinteraktywne warianty i zielony, rozwijany blok odpowiedzi.
- Quick Study: pytanie i natychmiast widoczna odpowiedź.
- Quiz interaktywny: wybór jednej lub wielu odpowiedzi, sprawdzenie i oznaczenie wariantów. Dla sprawdzonych kluczy: zielone rozwiązanie i czerwony błędny wybór. Dla warunkowych: zielone wskazanie klucza i pomarańczowa rozbieżność. Przy braku wiarygodnego klucza: informacja bez rozstrzygnięcia.
- Losowy quiz: losowanie kolejności pytań i wariantów.
- Egzamin próbny: 56 pytań / 57 minut, bez podglądu klucza do zakończenia.
- Powtórka błędów: ostatnie błędy punktowane oraz rozbieżności z kluczami niepunktowanymi zarejestrowane od wersji 1.1.0. Można też powtórzyć błędy i rozbieżności bezpośrednio z podsumowania sesji.
- Ulubione: pozycje oznaczone gwiazdką. Wybór tematu ogranicza sesje nauki i powtórek; egzamin obejmuje cały dostępny zakres punktowany.

Domyślna baza skrócona A to 238 pozycji źródłowych (237 z treścią); pełna to 345 (344 z treścią). M344 jest zachowany w pliku jako udokumentowany brak i pomijany w sesjach. Identyfikatory są wspólne dla obu zakresów, a postępy nie są dublowane.

We wszystkich trybach wyświetlane jest jedno pytanie na ekranie. Skróty klawiaturowe: `1–9` wybiera wariant w bieżącej kolejności, `Enter` sprawdza odpowiedź w quizie, strzałki `←/→` zmieniają pytanie, `F` przełącza ulubione, a `Spacja` odkrywa lub ukrywa odpowiedź w Classic Study. Natywne zachowanie aktywnych przycisków i pól ma pierwszeństwo (np. Enter na przycisku uruchamia ten przycisk).

Podsumowanie quizu oddziela zgodność z kluczem (w tym kluczami warunkowymi) od wyniku punktowanego. Nie zalicza pytań bez wiarygodnego klucza do błędów ani zgodności; niezaliczone i niesprawdzone odpowiedzi są liczone oddzielnie. Pytanie warunkowe nie staje się przez to pytaniem punktowanym.

Punktacja uwzględnia wyłącznie odpowiedzi o statusie SPRAWDZONE i cele w zakresie blueprintu. Inne pozycje są dostępne do nauki wraz ze statusem, odpowiedzią źródłową i uzasadnieniem, ale nie wpływają na wynik. W pytaniach wielokrotnego wyboru wymagany jest dokładny zestaw poprawnych odpowiedzi. Wynik egzaminu jest procentem, bez oficjalnego skalowania lub arbitralnego progu zaliczenia. Pula egzaminacyjna nie ma sprawdzonych pozycji dla domeny 1, dlatego przybliżony rozkład jest korygowany i jawnie prezentowany w podsumowaniu. To symulator edukacyjny, a nie oficjalny egzamin ani potwierdzenie gotowości do zdania certyfikacji.

## 4. Kopie zapasowe

Zakładka Dane > Eksportuj postępy pozwala zapisać ustawienia, wyniki, ulubione i sesję. Pełna kopia obejmuje również bazę. Oba rodzaje kopii można przywrócić przez import; przy eksporcie samych postępów trzeba wcześniej zaimportować zgodną bazę. Kopia zastępuje profil, nie łączy wyników. Nie publikuj kopii w repozytorium.

Pamięć przeglądarki może zostać wyczyszczona przez użytkownika lub system. Regularnie wykonuj kopie. Czas egzaminu biegnie również, gdy aplikacja nie jest na pierwszym planie. Otwarcie nowej sesji zastępuje niedokończoną sesję po potwierdzeniu.

## 5. Lokalny test na komputerze

Z katalogu rozpakowanej aplikacji uruchom np. `python -m http.server 8000`, otwórz `http://localhost:8000` i zaimportuj JSON. Nie używaj bezpośrednio `file://index.html`: service worker wymaga bezpiecznego kontekstu HTTPS lub localhost.

## 6. Prywatność i aktualizacje

Kod nie ma backendu, logowania, zewnętrznych skryptów, analityki ani synchronizacji chmurowej. Publiczny hosting obsługuje jedynie statyczne zasoby. Baza i postępy są w lokalnej pamięci przeglądarki (nie są szyfrowane przez aplikację). Używaj zaufanego repozytorium i adresu. W razie przyszłej zmiany kodu aktualizuj spójnie wersję zasobów w `index.html`, `sw.js` i oznaczenie aplikacji. Service worker pobiera kompletny zestaw zasobów przed aktywacją; nie usuwa IndexedDB. Opublikuj pliki razem i ponownie uruchom aplikację. Przed aktualizacją zrób pełną kopię.

Dokumentacja: https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
