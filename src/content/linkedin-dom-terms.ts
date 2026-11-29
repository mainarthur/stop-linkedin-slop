import { SupportedLocale } from '../shared/i18n/locales';

export interface LinkedInDomTerms {
  promoted: readonly string[];
  reposted: readonly string[];
  startPost: readonly string[];
  newsHeading: readonly string[];
  puzzlesHeading: readonly string[];
  recsHeading: readonly string[];
  socialActions: readonly string[];
  connectionSuffix: readonly string[];
  altNoise: readonly string[];
}

export const LINKEDIN_DOM_TERMS: Record<SupportedLocale, LinkedInDomTerms> = {
  en: {
    promoted: ['Promoted'],
    reposted: ['reposted'],
    startPost: ['Start a post'],
    newsHeading: ['LinkedIn News', 'Trending now'],
    puzzlesHeading: ["Today's puzzle", 'Today’s puzzle', 'Puzzles', 'Games'],
    recsHeading: ['Add to your feed', 'Promoted'],
    socialActions: ['Like', 'Reaction', 'Comment', 'Repost', 'Send'],
    connectionSuffix: ['following'],
    altNoise: ['view profile', 'profile photo', 'photo', 'logo'],
  },
  ar: {
    promoted: ['مروّج', 'مروج', 'إعلان ممول'],
    reposted: ['أعاد نشر', 'إعادة نشر'],
    startPost: ['ابدأ منشوراً', 'ابدأ منشورًا', 'إنشاء منشور'],
    newsHeading: ['أخبار LinkedIn', 'الأخبار الرائجة الآن'],
    puzzlesHeading: ['لغز اليوم', 'الألغاز', 'الألعاب'],
    recsHeading: ['أضف إلى موجزك', 'مروّج', 'مروج'],
    socialActions: ['إعجاب', 'تفاعل', 'تعليق', 'إعادة نشر', 'إرسال'],
    connectionSuffix: ['متابع', 'يتابع'],
    altNoise: ['عرض الملف الشخصي', 'صورة الملف الشخصي', 'صورة', 'شعار'],
  },
  bn: {
    promoted: ['প্রমোটেড', 'বিজ্ঞাপন'],
    reposted: ['রিপোস্ট করেছেন', 'পুনরায় পোস্ট করেছেন'],
    startPost: ['একটি পোস্ট শুরু করুন', 'পোস্ট লিখুন'],
    newsHeading: ['LinkedIn সংবাদ', 'LinkedIn নিউজ'],
    puzzlesHeading: ['আজকের পাজল', 'পাজল', 'গেমস'],
    recsHeading: ['আপনার ফিডে যোগ করুন', 'প্রমোটেড'],
    socialActions: ['লাইক', 'প্রতিক্রিয়া', 'মন্তব্য', 'রিপোস্ট', 'পাঠান'],
    connectionSuffix: ['অনুসরণ করছেন', 'ফলোয়িং'],
    altNoise: ['প্রোফাইল দেখুন', 'প্রোফাইল ছবি', 'ছবি', 'লোগো'],
  },
  'zh-CN': {
    promoted: ['推广', '赞助内容'],
    reposted: ['转发了', '转发'],
    startPost: ['发布动态', '开始发帖'],
    newsHeading: ['LinkedIn 新闻', '领英新闻', '热门话题'],
    puzzlesHeading: ['今日谜题', '益智游戏', '游戏'],
    recsHeading: ['添加到您的动态', '推广'],
    socialActions: ['赞', '心情', '评论', '转发', '发送'],
    connectionSuffix: ['关注中', '位关注者'],
    altNoise: ['查看个人资料', '头像', '照片', '徽标'],
  },
  'zh-TW': {
    promoted: ['推廣', '贊助'],
    reposted: ['轉發了', '轉發'],
    startPost: ['發起貼文', '建立貼文'],
    newsHeading: ['LinkedIn 新聞', '熱門焦點'],
    puzzlesHeading: ['今日謎題', '益智遊戲', '遊戲'],
    recsHeading: ['加到您的動態', '推廣'],
    socialActions: ['讚', '心情', '留言', '轉發', '傳送'],
    connectionSuffix: ['追蹤中'],
    altNoise: ['檢視個人檔案', '大頭貼照', '相片', '標誌'],
  },
  cs: {
    promoted: ['Propagováno', 'Sponzorováno'],
    reposted: ['znovu sdílel', 'sdílel příspěvek'],
    startPost: ['Začít příspěvek', 'Napsat příspěvek'],
    newsHeading: ['LinkedIn News', 'Zprávy na LinkedIn'],
    puzzlesHeading: ['Dnešní hlavolam', 'Hlavolamy', 'Hry'],
    recsHeading: ['Přidat do vašeho kanálu', 'Propagováno'],
    socialActions: ['Líbí se', 'Reakce', 'Komentář', 'Sdílet znovu', 'Odeslat'],
    connectionSuffix: ['sleduje', 'sledováno'],
    altNoise: ['zobrazit profil', 'profilová fotografie', 'fotografie', 'logo'],
  },
  da: {
    promoted: ['Sponsoreret', 'Promoveret'],
    reposted: ['genopslået', 'delte dette opslag'],
    startPost: ['Start et opslag', 'Skriv et opslag'],
    newsHeading: ['LinkedIn News', 'LinkedIn-nyheder'],
    puzzlesHeading: ['Dagens puslespil', 'Puslespil', 'Spil'],
    recsHeading: ['Føj til dit feed', 'Sponsoreret'],
    socialActions: ['Synes godt om', 'Reaktion', 'Kommentar', 'Genopslag', 'Send'],
    connectionSuffix: ['følger'],
    altNoise: ['vis profil', 'profilbillede', 'billede', 'logo'],
  },
  nl: {
    promoted: ['Gepromoot', 'Gesponsord'],
    reposted: ['heeft dit opnieuw gedeeld', 'opnieuw gedeeld'],
    startPost: ['Een bijdrage beginnen', 'Een bericht schrijven'],
    newsHeading: ['LinkedIn Nieuws', 'LinkedIn News'],
    puzzlesHeading: ['Puzzel van vandaag', 'Puzzels', 'Spellen'],
    recsHeading: ['Toevoegen aan uw feed', 'Toevoegen aan je feed', 'Gepromoot'],
    socialActions: ['Interessant', 'Reactie', 'Commentaar', 'Opnieuw delen', 'Verzenden'],
    connectionSuffix: ['volgend'],
    altNoise: ['profiel weergeven', 'profielfoto', 'foto', 'logo'],
  },
  fi: {
    promoted: ['Mainostettu', 'Sponsoroitu'],
    reposted: ['jakoi uudelleen', 'uudelleenjakoi'],
    startPost: ['Aloita julkaisu', 'Kirjoita julkaisu'],
    newsHeading: ['LinkedIn News', 'LinkedIn-uutiset'],
    puzzlesHeading: ['Päivän pulma', 'Pulmat', 'Pelit'],
    recsHeading: ['Lisää syötteeseesi', 'Mainostettu'],
    socialActions: ['Tykkää', 'Reaktio', 'Kommentoi', 'Jaa uudelleen', 'Lähetä'],
    connectionSuffix: ['seuraa', 'seurataan'],
    altNoise: ['näytä profiili', 'profiilikuva', 'kuva', 'logo'],
  },
  fr: {
    promoted: ['Sponsorisé', 'Post sponsorisé'],
    reposted: ['a republié', 'republié'],
    startPost: ['Commencer un post', 'Créer un post'],
    newsHeading: ['LinkedIn Actualités', 'LinkedIn News'],
    puzzlesHeading: ['Jeu du jour', 'Casse-têtes', 'Jeux'],
    recsHeading: ['Ajouter à votre fil', 'Sponsorisé'],
    socialActions: ['J’aime', "J'aime", 'Réaction', 'Commenter', 'Republier', 'Envoyer'],
    connectionSuffix: ['suivi', 'abonné'],
    altNoise: ['voir le profil', 'photo de profil', 'photo', 'logo'],
  },
  de: {
    promoted: ['Anzeige', 'Gesponsert'],
    reposted: ['hat dies geteilt', 'geteilt'],
    startPost: ['Beitrag beginnen', 'Beitrag schreiben'],
    newsHeading: ['LinkedIn News', 'Aktuelle Meldungen'],
    puzzlesHeading: ['Rätsel des Tages', 'Rätsel', 'Spiele'],
    recsHeading: ['Zu Ihrem Feed hinzufügen', 'Anzeige'],
    socialActions: ['Gefällt mir', 'Reaktion', 'Kommentar', 'Erneut teilen', 'Senden'],
    connectionSuffix: ['folge ich', 'folgen'],
    altNoise: ['profil anzeigen', 'profilfoto', 'foto', 'logo'],
  },
  el: {
    promoted: ['Προωθημένη', 'Προωθημένο', 'Χορηγούμενη'],
    reposted: ['αναδημοσίευσε', 'κοινοποίησε ξανά'],
    startPost: ['Ξεκινήστε μια ανάρτηση', 'Δημιουργία ανάρτησης'],
    newsHeading: ['LinkedIn News', 'Ειδήσεις LinkedIn'],
    puzzlesHeading: ['Σημερινό παζλ', 'Παζλ', 'Παιχνίδια'],
    recsHeading: ['Προσθήκη στη ροή σας', 'Προωθημένη'],
    socialActions: ['Μου αρέσει', 'Αντίδραση', 'Σχόλιο', 'Αναδημοσίευση', 'Αποστολή'],
    connectionSuffix: ['ακολουθείτε', 'ακολουθεί'],
    altNoise: ['προβολή προφίλ', 'φωτογραφία προφίλ', 'φωτογραφία', 'λογότυπο'],
  },
  he: {
    promoted: ['מקודם', 'ממומן'],
    reposted: ['שיתף מחדש', 'שיתפה מחדש'],
    startPost: ['התחל פוסט', 'כתוב פוסט'],
    newsHeading: ['חדשות LinkedIn', 'LinkedIn News'],
    puzzlesHeading: ['החידה היומית', 'חידות', 'משחקים'],
    recsHeading: ['הוסף לפיד שלך', 'מקודם'],
    socialActions: ['לייק', 'תגובה', 'הגב', 'שתף מחדש', 'שלח'],
    connectionSuffix: ['עוקב', 'במעקב'],
    altNoise: ['הצג פרופיל', 'תמונת פרופיל', 'תמונה', 'לוגו'],
  },
  hi: {
    promoted: ['प्रमोटेड', 'प्रचारित'],
    reposted: ['रीपोस्ट किया', 'पुनः पोस्ट किया'],
    startPost: ['पोस्ट शुरू करें', 'पोस्ट लिखें'],
    newsHeading: ['LinkedIn समाचार', 'LinkedIn News'],
    puzzlesHeading: ['आज की पहेली', 'पहेलियाँ', 'गेम्स'],
    recsHeading: ['अपने फ़ीड में जोड़ें', 'प्रमोटेड'],
    socialActions: ['लाइक', 'प्रतिक्रिया', 'कमेंट', 'रीपोस्ट', 'भेजें'],
    connectionSuffix: ['फ़ॉलो कर रहे हैं', 'फ़ॉलोइंग'],
    altNoise: ['प्रोफ़ाइल देखें', 'प्रोफ़ाइल फ़ोटो', 'फ़ोटो', 'लोगो'],
  },
  hu: {
    promoted: ['Hirdetés', 'Kiemelt', 'Szponzorált'],
    reposted: ['újraküldte', 'megosztotta'],
    startPost: ['Bejegyzés indítása', 'Bejegyzés írása'],
    newsHeading: ['LinkedIn Hírek', 'LinkedIn News'],
    puzzlesHeading: ['A mai rejtvény', 'Rejtvények', 'Játékok'],
    recsHeading: ['Felvétel a hírfolyamba', 'Hirdetés'],
    socialActions: ['Tetszik', 'Reakció', 'Hozzászólás', 'Újramegosztás', 'Küldés'],
    connectionSuffix: ['követed', 'követi'],
    altNoise: ['profil megtekintése', 'profilkép', 'fénykép', 'logó'],
  },
  id: {
    promoted: ['Dipromosikan', 'Bersponsor'],
    reposted: ['memposting ulang', 'membagikan ulang'],
    startPost: ['Mulai buat postingan', 'Buat postingan'],
    newsHeading: ['LinkedIn News', 'Berita LinkedIn'],
    puzzlesHeading: ['Teka-teki hari ini', 'Teka-teki', 'Game'],
    recsHeading: ['Tambahkan ke feed Anda', 'Dipromosikan'],
    socialActions: ['Suka', 'Reaksi', 'Komentar', 'Posting ulang', 'Kirim'],
    connectionSuffix: ['mengikuti'],
    altNoise: ['lihat profil', 'foto profil', 'foto', 'logo'],
  },
  it: {
    promoted: ['Sponsorizzato', 'Promosso'],
    reposted: ['ha diffuso questo post', 'ripubblicato'],
    startPost: ['Avvia un post', 'Scrivi un post'],
    newsHeading: ['LinkedIn Notizie', 'LinkedIn News'],
    puzzlesHeading: ['Il rompicapo di oggi', 'Rompicapi', 'Giochi'],
    recsHeading: ['Aggiungi al tuo feed', 'Sponsorizzato'],
    socialActions: ['Consiglia', 'Reazione', 'Commenta', 'Diffondi', 'Invia'],
    connectionSuffix: ['segui già', 'seguiti'],
    altNoise: ['visualizza profilo', 'foto del profilo', 'foto', 'logo'],
  },
  ja: {
    promoted: ['プロモーション', '広告'],
    reposted: ['リポスト', '再投稿しました'],
    startPost: ['投稿を開始', '投稿を作成'],
    newsHeading: ['LinkedIn ニュース', 'LinkedInニュース'],
    puzzlesHeading: ['今日のパズル', 'パズル', 'ゲーム'],
    recsHeading: ['フィードに追加', 'プロモーション'],
    socialActions: ['いいね', 'リアクション', 'コメント', 'リポスト', '送信'],
    connectionSuffix: ['フォロー中'],
    altNoise: ['プロフィールを表示', 'プロフィール写真', '写真', 'ロゴ'],
  },
  ko: {
    promoted: ['프로모션', '광고'],
    reposted: ['퍼감', '다시 게시함'],
    startPost: ['글 쓰기', '게시물 작성'],
    newsHeading: ['LinkedIn 뉴스', 'LinkedIn News'],
    puzzlesHeading: ['오늘의 퍼즐', '퍼즐', '게임'],
    recsHeading: ['피드에 추가', '프로모션'],
    socialActions: ['추천', '반응', '댓글', '퍼가기', '보내기'],
    connectionSuffix: ['팔로잉'],
    altNoise: ['프로필 보기', '프로필 사진', '사진', '로고'],
  },
  ms: {
    promoted: ['Dipromosikan', 'Ditaja'],
    reposted: ['menyiarkan semula', 'berkongsi semula'],
    startPost: ['Mulakan siaran', 'Tulis siaran'],
    newsHeading: ['LinkedIn News', 'Berita LinkedIn'],
    puzzlesHeading: ['Teka-teki hari ini', 'Teka-teki', 'Permainan'],
    recsHeading: ['Tambah ke suapan anda', 'Dipromosikan'],
    socialActions: ['Suka', 'Reaksi', 'Komen', 'Siar semula', 'Hantar'],
    connectionSuffix: ['mengikuti'],
    altNoise: ['lihat profil', 'foto profil', 'foto', 'logo'],
  },
  mr: {
    promoted: ['प्रमोट केलेले', 'प्रमोटेड'],
    reposted: ['रीपोस्ट केले', 'पुन्हा शेअर केले'],
    startPost: ['पोस्ट सुरू करा', 'पोस्ट लिहा'],
    newsHeading: ['LinkedIn बातम्या', 'LinkedIn News'],
    puzzlesHeading: ['आजचे कोडे', 'कोडी', 'खेळ'],
    recsHeading: ['तुमच्या फीडमध्ये जोडा', 'प्रमोट केलेले'],
    socialActions: ['पसंत', 'प्रतिक्रिया', 'टिप्पणी', 'रीपोस्ट', 'पाठवा'],
    connectionSuffix: ['फॉलो करत आहात', 'फॉलोइंग'],
    altNoise: ['प्रोफाइल पहा', 'प्रोफाइल फोटो', 'फोटो', 'लोगो'],
  },
  no: {
    promoted: ['Sponset', 'Promotert'],
    reposted: ['delte på nytt', 'repostet'],
    startPost: ['Start et innlegg', 'Skriv et innlegg'],
    newsHeading: ['LinkedIn News', 'LinkedIn-nyheter'],
    puzzlesHeading: ['Dagens puslespill', 'Puslespill', 'Spill'],
    recsHeading: ['Legg til i strømmen din', 'Sponset'],
    socialActions: ['Liker', 'Reaksjon', 'Kommenter', 'Del på nytt', 'Send'],
    connectionSuffix: ['følger'],
    altNoise: ['vis profil', 'profilbilde', 'bilde', 'logo'],
  },
  fa: {
    promoted: ['تبلیغ‌شده', 'تبلیغ شده', 'پست تبلیغاتی'],
    reposted: ['بازنشر کرد', 'بازنشر'],
    startPost: ['شروع یک پست', 'نوشتن پست'],
    newsHeading: ['اخبار لینکدین', 'LinkedIn News'],
    puzzlesHeading: ['معمای امروز', 'معماها', 'بازی‌ها'],
    recsHeading: ['افزودن به فید شما', 'تبلیغ‌شده'],
    socialActions: ['پسندیدن', 'واکنش', 'نظر', 'بازنشر', 'ارسال'],
    connectionSuffix: ['دنبال می‌کنید', 'دنبال‌شونده'],
    altNoise: ['مشاهده پروفایل', 'عکس پروفایل', 'عکس', 'لوگو'],
  },
  pl: {
    promoted: ['Promowane', 'Sponsorowane'],
    reposted: ['udostępnił(a) ponownie', 'udostępniono ponownie'],
    startPost: ['Zacznij publikację', 'Utwórz publikację'],
    newsHeading: ['LinkedIn News', 'Wiadomości LinkedIn'],
    puzzlesHeading: ['Dzisiejsza łamigłówka', 'Łamigłówki', 'Gry'],
    recsHeading: ['Dodaj do swojego kanału', 'Promowane'],
    socialActions: ['Poleć', 'Reakcja', 'Komentarz', 'Udostępnij ponownie', 'Wyślij'],
    connectionSuffix: ['obserwujesz', 'obserwowani'],
    altNoise: ['wyświetl profil', 'zdjęcie profilowe', 'zdjęcie', 'logo'],
  },
  pt: {
    promoted: ['Promovido', 'Patrocinado'],
    reposted: ['compartilhou novamente', 'repostou'],
    startPost: ['Começar uma publicação', 'Iniciar publicação'],
    newsHeading: ['LinkedIn Notícias', 'LinkedIn News'],
    puzzlesHeading: ['Desafio de hoje', 'Quebra-cabeças', 'Jogos'],
    recsHeading: ['Adicionar ao seu feed', 'Promovido'],
    socialActions: ['Gostei', 'Reação', 'Comentar', 'Compartilhar', 'Enviar'],
    connectionSuffix: ['seguindo'],
    altNoise: ['visualizar perfil', 'foto do perfil', 'foto', 'logo'],
  },
  pa: {
    promoted: ['ਪ੍ਰਮੋਟ ਕੀਤਾ', 'ਪ੍ਰਮੋਟਡ'],
    reposted: ['ਰੀਪੋਸਟ ਕੀਤਾ', 'ਦੁਬਾਰਾ ਸਾਂਝਾ ਕੀਤਾ'],
    startPost: ['ਪੋਸਟ ਸ਼ੁਰੂ ਕਰੋ', 'ਪੋਸਟ ਲਿਖੋ'],
    newsHeading: ['LinkedIn ਖ਼ਬਰਾਂ', 'LinkedIn News'],
    puzzlesHeading: ['ਅੱਜ ਦੀ ਪਹੇਲੀ', 'ਪਹੇਲੀਆਂ', 'ਖੇਡਾਂ'],
    recsHeading: ['ਆਪਣੀ ਫੀਡ ਵਿੱਚ ਸ਼ਾਮਲ ਕਰੋ', 'ਪ੍ਰਮੋਟ ਕੀਤਾ'],
    socialActions: ['ਪਸੰਦ', 'ਪ੍ਰਤੀਕਿਰਿਆ', 'ਟਿੱਪਣੀ', 'ਰੀਪੋਸਟ', 'ਭੇਜੋ'],
    connectionSuffix: ['ਫਾਲੋ ਕਰ ਰਹੇ ਹੋ', 'ਫਾਲੋਇੰਗ'],
    altNoise: ['ਪ੍ਰੋਫਾਈਲ ਵੇਖੋ', 'ਪ੍ਰੋਫਾਈਲ ਫੋਟੋ', 'ਫੋਟੋ', 'ਲੋਗੋ'],
  },
  ro: {
    promoted: ['Promovat', 'Sponsorizat'],
    reposted: ['a repostat', 'repostat'],
    startPost: ['Începe o postare', 'Scrie o postare'],
    newsHeading: ['LinkedIn News', 'Știri LinkedIn'],
    puzzlesHeading: ['Puzzle-ul de azi', 'Puzzle-uri', 'Jocuri'],
    recsHeading: ['Adaugă în fluxul tău', 'Promovat'],
    socialActions: ['Apreciază', 'Reacție', 'Comentează', 'Repostează', 'Trimite'],
    connectionSuffix: ['urmărești', 'urmărit'],
    altNoise: ['vezi profilul', 'fotografie de profil', 'fotografie', 'siglă'],
  },
  ru: {
    promoted: ['Продвигается', 'Реклама'],
    reposted: ['поделился', 'сделал(а) репост', 'репост'],
    startPost: ['Начать публикацию', 'Создать публикацию'],
    newsHeading: ['Новости LinkedIn', 'LinkedIn News'],
    puzzlesHeading: ['Головоломка дня', 'Головоломки', 'Игры'],
    recsHeading: ['Добавить в ленту', 'Продвигается'],
    socialActions: ['Нравится', 'Реакция', 'Комментировать', 'Поделиться', 'Отправить'],
    connectionSuffix: ['вы отслеживаете', 'отслеживается'],
    altNoise: ['просмотреть профиль', 'фото профиля', 'фото', 'логотип'],
  },
  es: {
    promoted: ['Promocionado', 'Patrocinado'],
    reposted: ['ha compartido esto', 'compartió esto'],
    startPost: ['Crear publicación', 'Iniciar una publicación'],
    newsHeading: ['LinkedIn Noticias', 'LinkedIn News'],
    puzzlesHeading: ['Juego de hoy', 'Puzles', 'Juegos'],
    recsHeading: ['Añadir a tu feed', 'Promocionado'],
    socialActions: ['Recomendar', 'Reacción', 'Comentar', 'Compartir', 'Enviar'],
    connectionSuffix: ['siguiendo'],
    altNoise: ['ver perfil', 'foto de perfil', 'foto', 'logotipo'],
  },
  sv: {
    promoted: ['Marknadsfört', 'Sponsrat'],
    reposted: ['delade igen', 'återpublicerade'],
    startPost: ['Påbörja ett inlägg', 'Skriv ett inlägg'],
    newsHeading: ['LinkedIn News', 'LinkedIn-nyheter'],
    puzzlesHeading: ['Dagens pussel', 'Pussel', 'Spel'],
    recsHeading: ['Lägg till i ditt flöde', 'Marknadsfört'],
    socialActions: ['Gilla', 'Reaktion', 'Kommentera', 'Dela igen', 'Skicka'],
    connectionSuffix: ['följer'],
    altNoise: ['visa profil', 'profilbild', 'bild', 'logotyp'],
  },
  tl: {
    promoted: ['Na-promote', 'Promoted'],
    reposted: ['ni-repost', 'nag-repost'],
    startPost: ['Magsimula ng post', 'Gumawa ng post'],
    newsHeading: ['LinkedIn News', 'Balita sa LinkedIn'],
    puzzlesHeading: ['Puzzle ngayong araw', 'Mga Puzzle', 'Mga Laro'],
    recsHeading: ['Idagdag sa iyong feed', 'Na-promote'],
    socialActions: ['I-like', 'Reaksyon', 'Magkomento', 'I-repost', 'Ipadala'],
    connectionSuffix: ['sumusubaybay', 'following'],
    altNoise: ['tingnan ang profile', 'larawan sa profile', 'larawan', 'logo'],
  },
  te: {
    promoted: ['ప్రమోట్ చేయబడింది', 'ప్రమోటెడ్'],
    reposted: ['రీపోస్ట్ చేశారు', 'మళ్లీ షేర్ చేశారు'],
    startPost: ['పోస్ట్ ప్రారంభించండి', 'పోస్ట్ రాయండి'],
    newsHeading: ['LinkedIn వార్తలు', 'LinkedIn News'],
    puzzlesHeading: ['నేటి పజిల్', 'పజిల్స్', 'గేమ్స్'],
    recsHeading: ['మీ ఫీడ్‌కు జోడించండి', 'ప్రమోట్ చేయబడింది'],
    socialActions: ['లైక్', 'ప్రతిచర్య', 'వ్యాఖ్య', 'రీపోస్ట్', 'పంపు'],
    connectionSuffix: ['అనుసరిస్తున్నారు', 'ఫాలోయింగ్'],
    altNoise: ['ప్రొఫైల్ చూడండి', 'ప్రొఫైల్ ఫోటో', 'ఫోటో', 'లోగో'],
  },
  th: {
    promoted: ['ได้รับการโปรโมต', 'โปรโมต'],
    reposted: ['แชร์ซ้ำ', 'รีโพสต์'],
    startPost: ['เริ่มเขียนโพสต์', 'สร้างโพสต์'],
    newsHeading: ['LinkedIn News', 'ข่าวสาร LinkedIn'],
    puzzlesHeading: ['ปริศนาวันนี้', 'ปริศนา', 'เกม'],
    recsHeading: ['เพิ่มไปยังฟีดของคุณ', 'ได้รับการโปรโมต'],
    socialActions: ['ถูกใจ', 'ความรู้สึก', 'แสดงความคิดเห็น', 'แชร์ซ้ำ', 'ส่ง'],
    connectionSuffix: ['กำลังติดตาม'],
    altNoise: ['ดูโปรไฟล์', 'รูปโปรไฟล์', 'รูปภาพ', 'โลโก้'],
  },
  tr: {
    promoted: ['Tanıtılan', 'Sponsorlu'],
    reposted: ['yeniden paylaştı', 'yeniden yayınladı'],
    startPost: ['Gönderi başlat', 'Bir gönderi başlatın'],
    newsHeading: ['LinkedIn Haberler', 'LinkedIn News'],
    puzzlesHeading: ['Günün bulmacası', 'Bulmacalar', 'Oyunlar'],
    recsHeading: ['Akışınıza ekleyin', 'Tanıtılan'],
    socialActions: ['Beğen', 'İfade', 'Yorum Yap', 'Yeniden Paylaş', 'Gönder'],
    connectionSuffix: ['takip ediliyor'],
    altNoise: ['profili görüntüle', 'profil fotoğrafı', 'fotoğraf', 'logo'],
  },
  uk: {
    promoted: ['Просувається', 'Реклама'],
    reposted: ['поділився(лася)', 'зробив(ла) репост'],
    startPost: ['Почати допис', 'Створити допис'],
    newsHeading: ['Новини LinkedIn', 'LinkedIn News'],
    puzzlesHeading: ['Головоломка дня', 'Головоломки', 'Ігри'],
    recsHeading: ['Додати до стрічки', 'Просувається'],
    socialActions: ['Подобається', 'Реакція', 'Коментувати', 'Поширити', 'Надіслати'],
    connectionSuffix: ['відстежуєте', 'відстежується'],
    altNoise: ['переглянути профіль', 'фото профілю', 'фото', 'логотип'],
  },
  vi: {
    promoted: ['Được quảng bá', 'Được tài trợ'],
    reposted: ['đã đăng lại', 'đăng lại'],
    startPost: ['Bắt đầu bài viết', 'Tạo bài viết'],
    newsHeading: ['Tin tức LinkedIn', 'LinkedIn News'],
    puzzlesHeading: ['Câu đố hôm nay', 'Trò chơi trí tuệ', 'Trò chơi'],
    recsHeading: ['Thêm vào bảng tin của bạn', 'Được quảng bá'],
    socialActions: ['Thích', 'Cảm xúc', 'Bình luận', 'Đăng lại', 'Gửi'],
    connectionSuffix: ['đang theo dõi'],
    altNoise: ['xem hồ sơ', 'ảnh hồ sơ', 'ảnh', 'biểu trưng'],
  },
};

export interface CompiledDomMatchers {
  promotedExactRe: RegExp;
  promotedContainsRe: RegExp;
  repostedRe: RegExp;
  startPostRe: RegExp;
  newsHeadingRe: RegExp;
  puzzlesHeadingRe: RegExp;
  recsHeadingRe: RegExp;
  connectionSuffixRe: RegExp;
  altNoiseRe: RegExp;
  socialActionSelector: string;
}

const matcherCache = new Map<SupportedLocale, CompiledDomMatchers>();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function collectTerms(
  locale: SupportedLocale,
  pick: (terms: LinkedInDomTerms) => readonly string[]
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const sources =
    locale === 'en'
      ? [LINKEDIN_DOM_TERMS.en]
      : [LINKEDIN_DOM_TERMS[locale] ?? LINKEDIN_DOM_TERMS.en, LINKEDIN_DOM_TERMS.en];

  for (const src of sources) {
    for (const term of pick(src)) {
      const cleaned = term.trim();
      const lower = cleaned.toLowerCase();
      if (cleaned && !seen.has(lower)) {
        seen.add(lower);
        ordered.push(cleaned);
      }
    }
  }
  return ordered;
}

function unionPattern(terms: string[]): string {
  return terms.map(escapeRegex).join('|');
}

function buildBoundaryRegex(terms: string[]): RegExp {
  const asciiTerms = terms.filter((t) => /^[a-z0-9\s.'’\-]+$/i.test(t));
  const unicodeTerms = terms.filter((t) => !/^[a-z0-9\s.'’\-]+$/i.test(t));
  const parts: string[] = [];
  if (asciiTerms.length > 0) {
    parts.push(`\\b(?:${unionPattern(asciiTerms)})\\b`);
  }
  if (unicodeTerms.length > 0) {
    parts.push(`(?:${unionPattern(unicodeTerms)})`);
  }
  return new RegExp(parts.join('|'), 'i');
}

export function getDomMatchers(locale: SupportedLocale): CompiledDomMatchers {
  const cached = matcherCache.get(locale);
  if (cached) return cached;

  const promotedTerms = collectTerms(locale, (t) => t.promoted);
  const repostedTerms = collectTerms(locale, (t) => t.reposted);
  const startPostTerms = collectTerms(locale, (t) => t.startPost);
  const newsTerms = collectTerms(locale, (t) => t.newsHeading);
  const puzzlesTerms = collectTerms(locale, (t) => t.puzzlesHeading);
  const recsTerms = collectTerms(locale, (t) => t.recsHeading);
  const socialTerms = collectTerms(locale, (t) => t.socialActions);
  const connectionTerms = collectTerms(locale, (t) => t.connectionSuffix);
  const altNoiseTerms = collectTerms(locale, (t) => t.altNoise);

  const socialSelectors = [
    '[data-view-name*="reaction"]',
    'button[aria-pressed]',
    ...socialTerms.map((term) => `button[aria-label*="${term.replace(/"/g, '\\"')}" i]`),
  ];

  const compiled: CompiledDomMatchers = {
    promotedExactRe: new RegExp(`^(?:${unionPattern(promotedTerms)})$`, 'i'),
    promotedContainsRe: buildBoundaryRegex(promotedTerms),
    repostedRe: buildBoundaryRegex(repostedTerms),
    startPostRe: new RegExp(`^(?:${unionPattern(startPostTerms)})$`, 'i'),
    newsHeadingRe: new RegExp(unionPattern(newsTerms), 'i'),
    puzzlesHeadingRe: new RegExp(unionPattern(puzzlesTerms), 'i'),
    recsHeadingRe: new RegExp(unionPattern(recsTerms), 'i'),
    connectionSuffixRe: new RegExp(
      `\\s*[•·]\\s*(?:1st|2nd|3rd\\+?|\\d+(?:st|nd|rd|th)|${unionPattern(connectionTerms)}).*$`,
      'i'
    ),
    altNoiseRe: new RegExp(`(?:${unionPattern(altNoiseTerms)})`, 'gi'),
    socialActionSelector: socialSelectors.join(', '),
  };

  matcherCache.set(locale, compiled);
  return compiled;
}
