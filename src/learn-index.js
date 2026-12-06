// The course in brief, for the pages that only count lessons and stars (the entry card, the coach's summary):
// id, piece, title [en, ru, he, fr] and the kind of each step (g: reach the stars, q: one task, b: pawn battle).
// The lessons themselves are in learn.js, loaded with the course. test/learn.mjs checks that the two agree.
const KIND = {g: 'go', q: 'q', b: 'battle'};
export const LESSONS = [
  ["rook", "wr", ["The rook", "Ладья", "הצריח", "La tour"], "ggg"],
  ["bishop", "wb", ["The bishop", "Слон", "הרץ", "Le fou"], "ggg"],
  ["queen", "wq", ["The queen", "Ферзь", "המלכה", "La dame"], "gg"],
  ["king", "wk", ["The king", "Король", "המלך", "Le roi"], "gg"],
  ["knight", "wn", ["The knight", "Конь", "הפרש", "Le cavalier"], "gggg"],
  ["pawn", "wp", ["The pawn", "Пешка", "הרגלי", "Le pion"], "ggg"],
  ["take", "bn", ["Taking and keeping safe", "Взятие и защита", "אכילה והגנה", "Prendre et protéger"], "qqq"],
  ["check", "bk", ["Check", "Шах", "שח", "Échec"], "qqqqq"],
  ["mate", "wq", ["Checkmate", "Мат", "מט", "Échec et mat"], "qqq"],
  ["stale", "bk", ["Stalemate", "Пат", "פט", "Le pat"], "qq"],
  ["castle", "wk", ["Castling", "Рокировка", "הצרחה", "Le roque"], "qq"],
  ["battle", "bp", ["The pawn battle", "Пешечный бой", "קרב הרגלים", "La bataille de pions"], "bb"],
  ["start", "wp", ["How to start a game", "Как начать партию", "איך מתחילים משחק", "Comment commencer une partie"], "qqq"],
  ["guard", "wb", ["Do not give pieces away", "Не зевай", "לא מפקירים כלים", "Ne donne pas tes pièces"], "qqq"],
  ["mates", "wr", ["Simple mates", "Простые маты", "מטים פשוטים", "Mats simples"], "qqqq"]
].map(([id, piece, title, kinds]) => ({id, piece, title, steps: [...kinds].map(k => ({k: KIND[k]}))}));
