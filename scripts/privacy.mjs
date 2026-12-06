// The privacy page of the chess room and of its store app: /play-with-simba/privacy.html, in four languages on one page.
// The stores ask for its address. It says only what the code does: no accounts, no analytics, no advertising,
// progress kept on the device, and the two outside requests the game can make.
import {writeFileSync} from 'node:fs';
const T = {
  en: ['Privacy', 'Updated 6 December 2026', [
    'The chess room “Play with Simba” and its app for iPhone and Android are made by the nonprofit Tsameret HaShivyon (Ashdod) for the Tsameret-Duna chess club.',
    'We do not ask for a name, an e-mail or an account. There is no advertising, no analytics and no tracking in the game or the app.',
    'Progress, settings, homework results and the diary stay on your device only (in the browser’s or the app’s own storage). Deleting the app or clearing the site data removes them.',
    'The game asks the club’s site, tsamerethashivyon.com, for the training schedule and for the pictures on the coach’s stories. These requests carry no personal data.',
    'Only if you type a lichess nickname to look at your own games, that nickname is sent to lichess.org to fetch public games. It is not kept after the tab or app is closed.',
    'The app may show a daily reminder for the puzzle of the day, only if you switch it on. It is set on your phone and nothing is sent anywhere.',
    'Links that leave the app (the club’s site, articles) open only after a grown-up answers a short sum.',
    'Questions: write to the club through the contact page of tsamerethashivyon.com.']],
  ru: ['Конфиденциальность', 'Обновлено 6 декабря 2026', [
    'Шахматную комнату «Играй с Симбой» и её приложение для iPhone и Android делает амута «Цамерет аШивьон» (Ашдод) для шахматного клуба «Цамерет-Дюна».',
    'Мы не спрашиваем имя, почту и не заводим учётные записи. В игре и в приложении нет рекламы, аналитики и слежки.',
    'Прогресс, настройки, результаты заданий и дневник хранятся только на вашем устройстве (в памяти браузера или самого приложения). Удаление приложения или данных сайта стирает их.',
    'Игра запрашивает у сайта клуба tsamerethashivyon.com расписание тренировок и картинки к рассказам о тренере. В этих запросах нет личных данных.',
    'Только если вы впишете ник на lichess, чтобы посмотреть свои партии, этот ник уходит на lichess.org за открытыми партиями. После закрытия вкладки или приложения он не хранится.',
    'Приложение может напоминать о задаче дня, только если вы это включили. Напоминание ставится на самом телефоне, никуда ничего не отправляется.',
    'Ссылки, ведущие из приложения (сайт клуба, статьи), открываются только после того, как взрослый решит короткий пример.',
    'Вопросы: напишите клубу через страницу контактов на tsamerethashivyon.com.']],
  he: ['פרטיות', 'עודכן ב־6 בדצמבר 2026', [
    'את חדר השחמט „לשחק עם סימבה” ואת האפליקציה שלו ל־iPhone ול־Android מכינה העמותה צמרת השוויון (אשדוד) עבור מועדון השחמט צמרת־דיונה.',
    'איננו מבקשים שם, דוא״ל או חשבון. אין במשחק ובאפליקציה פרסומות, אנליטיקה או מעקב.',
    'ההתקדמות, ההגדרות, תוצאות שיעורי הבית והיומן נשמרים רק במכשיר שלכם (באחסון של הדפדפן או של האפליקציה). מחיקת האפליקציה או נתוני האתר מוחקת אותם.',
    'המשחק מבקש מאתר המועדון tsamerethashivyon.com את לוח האימונים ואת התמונות לסיפורים על המאמן. בבקשות האלה אין מידע אישי.',
    'רק אם תקלידו כינוי ב־lichess כדי לראות את המשחקים שלכם, הכינוי נשלח ל־lichess.org כדי להביא משחקים פומביים. הוא לא נשמר אחרי סגירת הלשונית או האפליקציה.',
    'האפליקציה יכולה להזכיר על חידת היום, רק אם הפעלתם זאת. התזכורת נקבעת בטלפון עצמו ושום דבר לא נשלח.',
    'קישורים שיוצאים מהאפליקציה (אתר המועדון, כתבות) נפתחים רק אחרי שמבוגר עונה על תרגיל קצר.',
    'שאלות: כתבו למועדון דרך דף יצירת הקשר ב־tsamerethashivyon.com.']],
  fr: ['Confidentialité', 'Mis à jour le 6 décembre 2026', [
    'La salle d’échecs « Joue avec Simba » et son application pour iPhone et Android sont faites par l’association Tsameret HaShivyon (Ashdod) pour le club d’échecs Tsameret-Duna.',
    'Nous ne demandons ni nom, ni e-mail, ni compte. Il n’y a ni publicité, ni statistiques de visite, ni pistage dans le jeu ou l’application.',
    'La progression, les réglages, les résultats des devoirs et le carnet restent sur votre appareil (dans le stockage du navigateur ou de l’application). Supprimer l’application ou les données du site les efface.',
    'Le jeu demande au site du club, tsamerethashivyon.com, le planning des entraînements et les images des récits sur l’entraîneur. Ces demandes ne contiennent aucune donnée personnelle.',
    'Seulement si vous tapez un pseudo lichess pour voir vos parties, ce pseudo est envoyé à lichess.org pour obtenir les parties publiques. Il n’est pas gardé après la fermeture de l’onglet ou de l’application.',
    'L’application peut rappeler le problème du jour, seulement si vous l’activez. Le rappel est réglé sur le téléphone et rien n’est envoyé.',
    'Les liens qui sortent de l’application (site du club, articles) ne s’ouvrent qu’après qu’un adulte a résolu un petit calcul.',
    'Questions : écrivez au club par la page de contact de tsamerethashivyon.com.']],
};
const sec = (lang, [h, d, ps]) => `<section id="${lang}" lang="${lang}"${lang === 'he' ? ' dir="rtl"' : ''}>
<h2>${h}</h2><p class="d">${d}</p>
${ps.map(p => `<p>${p}</p>`).join('\n')}
</section>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Play with Simba · Privacy</title><meta name="robots" content="noindex">
<style>body{margin:0;background:#1a0c38;color:#f6eefe;font:17px/1.55 system-ui,sans-serif}main{max-width:44rem;margin:0 auto;padding:1.5rem 1.2rem 3rem}
nav a{color:#ffb3d1;margin-inline-end:1rem}h1{font-size:1.5rem}h2{margin-top:2.4rem;color:#ffd36b}.d{opacity:.7;font-size:.9rem}section{border-top:1px solid #ffffff22}</style>
</head><body><main>
<h1>Play with Simba · Играй с Симбой · לשחק עם סימבה · Joue avec Simba</h1>
<nav><a href="#en">English</a><a href="#ru">Русский</a><a href="#he">עברית</a><a href="#fr">Français</a></nav>
${Object.entries(T).map(([l, t]) => sec(l, t)).join('\n')}
</main></body></html>
`;
writeFileSync(new URL('../dist/play-with-simba/privacy.html', import.meta.url), html);
console.log('privacy: dist/play-with-simba/privacy.html');
