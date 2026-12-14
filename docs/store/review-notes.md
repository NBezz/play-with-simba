# Notes for App Review (App Store Connect → App Review Information → Notes)

Paste the text below. Sign-in is not required, so leave "Sign-in required" unchecked.

---

Play with Simba is a free chess trainer made by the nonprofit Tsameret HaShivyon (Ashdod, Israel) for the children of
its chess club Tsameret-Duna, and open to everyone. No account, no ads, no in-app purchases, no analytics, no tracking.

What to try:
- "Play Simba": a full game against the club's cat at five levels; the top level uses the Stockfish engine on the device.
- "Puzzle of the day", the course "From zero" (lessons with mini-games), the mate trainer, and the games of the
  Jerusalem Masters 2026.
- Everything works offline: the whole game is inside the app.

Native features: haptic feedback on moves, captures, check and the win; an optional daily reminder for the puzzle of
the day (off by default; Settings menu, the palette button); the system share sheet; progress kept on the device.

Homework: the pupil opens the coach's link, solves the positions, then sends the result to the coach by WhatsApp or
copies the text to send it another way. Nothing is sent automatically.

Children: every link that leaves the app (the club's website, press articles, the Lichess credit of a puzzle, WhatsApp)
and the system share sheet first ask a grown-up a short multiplication question; links then open in the browser.

Data: the app has no accounts and collects no data. Progress, homework results, the diary and the coach's "My Group"
stay on the device (Android cloud backup and device transfer of the app's storage are off). The app asks the club's
website over HTTPS for the schedule and photos. Games for review are pasted as moves or PGN and analysed on the
device; the app has no Lichess user-name lookup (that exists only on the website).

Third-party software: the Stockfish chess engine (GPL v3). Its licence and the exact source of the version we use are
in the app (Settings menu → Licences) and at https://github.com/official-stockfish/Stockfish.

Privacy policy: https://tsamerethashivyon.com/play-with-simba/privacy.html (also inside the app, offline; it gives
a contact address for privacy questions and deletion requests)
Contact: the club through https://tsamerethashivyon.com
