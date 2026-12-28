# Splunk Admin Trainer 1.0.0

Prywatny trener SPLK-1003 w formie PWA (Progressive Web App). Interfejs po polsku, treść pytań w oryginale. Działa w przeglądarce oraz po dodaniu do ekranu początkowego iPhone'a. Nie wymaga backendu, konta w aplikacji ani zewnętrznych bibliotek.

## 1. Uruchomienie przez GitHub Pages

1. Rozpakuj archiwum `SPLUNK-ADMIN-TRAINER-PUBLIC-PWA-v1.0.0.zip`.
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

- Classic Study: oryginalne pytanie, warianty i ukryte rozwiązanie.
- Quick Study: pytanie i natychmiast widoczna odpowiedź.
- Quiz interaktywny: wybór jednej lub wielu odpowiedzi, sprawdzenie i wyjaśnienie.
- Losowy quiz: losowanie kolejności pytań i wariantów.
- Egzamin próbny: 56 pytań / 57 minut, bez podglądu klucza do zakończenia.
- Powtórka błędów: pozycje, na które ostatnia punktowana odpowiedź była błędna.
- Ulubione: pozycje oznaczone gwiazdką. Wybór tematu ogranicza sesje nauki i powtórek; egzamin obejmuje cały dostępny zakres punktowany.

Domyślna baza skrócona A to 238 pozycji źródłowych (237 z treścią); pełna to 345 (344 z treścią). M344 jest zachowany w pliku jako udokumentowany brak i pomijany w sesjach. Identyfikatory są wspólne dla obu zakresów, a postępy nie są dublowane.

Punktacja uwzględnia wyłącznie odpowiedzi o statusie SPRAWDZONE i cele w zakresie blueprintu. Inne pozycje są dostępne do nauki wraz ze statusem, odpowiedzią źródłową i uzasadnieniem, ale nie wpływają na wynik. W pytaniach wielokrotnego wyboru wymagany jest dokładny zestaw poprawnych odpowiedzi. Wynik egzaminu jest procentem, bez oficjalnego skalowania lub arbitralnego progu zaliczenia. Pula egzaminacyjna nie ma sprawdzonych pozycji dla domeny 1, dlatego przybliżony rozkład jest korygowany i jawnie prezentowany w podsumowaniu. To symulator edukacyjny, a nie oficjalny egzamin ani potwierdzenie gotowości do zdania certyfikacji.

## 4. Kopie zapasowe

Zakładka Dane > Eksportuj postępy pozwala zapisać ustawienia, wyniki, ulubione i sesję. Pełna kopia obejmuje również bazę. Oba rodzaje kopii można przywrócić przez import; przy eksporcie samych postępów trzeba wcześniej zaimportować zgodną bazę. Kopia zastępuje profil, nie łączy wyników. Nie publikuj kopii w repozytorium.

Pamięć przeglądarki może zostać wyczyszczona przez użytkownika lub system. Regularnie wykonuj kopie. Czas egzaminu biegnie również, gdy aplikacja nie jest na pierwszym planie. Otwarcie nowej sesji zastępuje niedokończoną sesję po potwierdzeniu.

## 5. Lokalny test na komputerze

Z katalogu rozpakowanej aplikacji uruchom np. `python -m http.server 8000`, otwórz `http://localhost:8000` i zaimportuj JSON. Nie używaj bezpośrednio `file://index.html`: service worker wymaga bezpiecznego kontekstu HTTPS lub localhost.

## 6. Prywatność i aktualizacje

Kod nie ma backendu, logowania, zewnętrznych skryptów, analityki ani synchronizacji chmurowej. Publiczny hosting obsługuje jedynie statyczne zasoby. Baza i postępy są w lokalnej pamięci przeglądarki (nie są szyfrowane przez aplikację). Używaj zaufanego repozytorium i adresu. W razie przyszłej zmiany kodu zwiększ wersję CACHE w `sw.js`, opublikuj pliki i ponownie uruchom aplikację. Przed aktualizacją zrób pełną kopię.

Dokumentacja: https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
