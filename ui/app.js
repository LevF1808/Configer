const status = document.getElementById("status");
const windowElement = document.querySelector(".window");
const pages = [...document.querySelectorAll(".page")];
const githubLink = document.getElementById("github-link");
const soundToggle = document.getElementById("sound-toggle");
const languageToggle = document.getElementById("language-toggle");
const startupAudio = document.getElementById("startup-audio");
const transitionAudio = document.getElementById("transition-audio");
const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
const settingsList = document.getElementById("settings-list");
const autoHdrInput = document.getElementById("auto-hdr-enabled");
const applyButton = document.getElementById("apply-button");
const stepIndicator = document.getElementById("step-indicator");
const progressFill = document.getElementById("progress-fill");
const stepCounter = document.getElementById("step-counter");
const rollbackButton = document.getElementById("rollback-button");
const windowsVersionInfoElement = document.getElementById("windows-version-info");
const allWizardSteps = [
  "theme",
  "accent-color",
  "extensions",
  "hidden-files",
  "clipboard",
  "this-pc",
  "text-scale",
  "cursor-size",
  "mouse-speed",
  "taskbar-alignment",
  "taskbar-search",
  "cursor",
  "night-light",
  "auto-hdr",
  "mouse-settings",
  "start-menu",
  "brightness",
  "auto-theme",
  "rainmeter",
  "rainmeter-skin",
  "wallpaper",
  "equalizer",
];
let wizardSteps = [...allWizardSteps];
let supportsWindows11Features = true;
let detectedWindowsVersion = null;
const windows11OnlyPages = new Set(["taskbar-alignment", "auto-hdr"]);
const progressBar = stepIndicator.querySelector(".progress");
const systemSettings = [
  ["show-hidden-files", "Показывать скрытые файлы", "show_hidden_files"],
  ["clipboard-history", "История буфера обмена (Win + V)", "clipboard_history"],
  ["explorer-this-pc", "Открывать проводник в разделе «Этот компьютер»", "explorer_this_pc"],
];
const customizableSettings = [
  {
    id: "text_scale",
    label: "Размер текста Windows",
    enabledId: "text-scale-enabled",
    valueId: "text-scale",
    type: "range",
    min: 100,
    max: 225,
    step: 5,
    defaultValue: 100,
    unit: "%",
  },
  {
    id: "cursor_size",
    label: "Размер указателя мыши",
    enabledId: "cursor-size-enabled",
    valueId: "cursor-size",
    type: "range",
    min: 1,
    max: 15,
    step: 1,
    defaultValue: 1,
  },
  {
    id: "mouse_speed",
    label: "Скорость указателя мыши",
    enabledId: "mouse-speed-enabled",
    valueId: "mouse-speed",
    type: "range",
    valueAsString: true,
    min: 1,
    max: 20,
    step: 1,
    defaultValue: 10,
  },
  {
    id: "mouse_primary_button",
    label: "Основная кнопка мыши",
    enabledId: "mouse-primary-enabled",
    valueId: "mouse-primary",
    type: "select",
    valueAsString: true,
    defaultValue: "0",
    choices: [["0", "Левая"], ["1", "Правая"]],
  },
  {
    id: "mouse_wheel_lines",
    label: "Строк прокрутки мыши за шаг",
    enabledId: "mouse-wheel-enabled",
    valueId: "mouse-wheel-lines",
    type: "select",
    valueAsString: true,
    defaultValue: "3",
    choices: [["1", "1 строка"], ["3", "3 строки"], ["5", "5 строк"], ["10", "10 строк"]],
  },
  {
    id: "start_recent_items",
    label: "Недавние элементы в меню «Пуск»",
    enabledId: "start-recent-enabled",
    valueId: "start-recent",
    type: "select",
    defaultValue: "1",
    choices: [["1", "Показывать"], ["0", "Скрыть"]],
  },
  {
    id: "start_track_apps",
    label: "Часто используемые приложения",
    enabledId: "start-apps-enabled",
    valueId: "start-apps",
    type: "select",
    defaultValue: "1",
    choices: [["1", "Показывать"], ["0", "Скрыть"]],
  },
  {
    id: "start_layout",
    label: "Макет меню «Пуск»",
    enabledId: "start-layout-enabled",
    valueId: "start-layout",
    type: "select",
    defaultValue: "0",
    choices: [["0", "По умолчанию"], ["1", "Больше закреплённых"], ["2", "Больше рекомендаций"]],
  },
  {
    id: "taskbar_alignment",
    label: "Выравнивание панели задач",
    enabledId: "taskbar-alignment-enabled",
    valueId: "taskbar-alignment",
    type: "select",
    defaultValue: "1",
    choices: [["1", "По центру"], ["0", "Слева"]],
  },
  {
    id: "taskbar_search",
    label: "Поиск на панели задач",
    enabledId: "taskbar-search-enabled",
    valueId: "taskbar-search",
    type: "select",
    defaultValue: "2",
    choices: [["2", "Строка поиска"], ["1", "Только значок"], ["0", "Скрыть"]],
  },
  {
    id: "accent_color",
    label: "Акцентный цвет Windows",
    enabledId: "accent-color-enabled",
    valueId: "accent-color",
    type: "color",
    defaultValue: "#0078d7",
  },
];
progressBar.setAttribute("aria-valuemax", wizardSteps.length);
let ready = false;
let applying = false;
let completed = false;
let autoHdrInitial = null;
let selectedWallpaper = null;
let selectedCursor = null;
let restoringProgress = true;
let navigatedDuringRestore = false;
let pageSaveQueue = Promise.resolve();
let soundEnabled = true;
let startupSoundPending = false;
let soundError = "";
let interfaceLanguage = "ru";

const translations = new Map(Object.entries({
  "Переключить оформление": "Switch appearance",
  "Переключить язык": "Switch language",
  "Репозиторий Configer на GitHub": "Configer repository on GitHub",
  "Выключить звук": "Turn sound off",
  "Включить звук": "Turn sound on",
  "Шаг мастера": "Wizard progress",
  "Добро пожаловать в Configer!": "Welcome to Configer!",
  "Начать настройку": "Start setup",
  "Попросить ИИ настроить": "Ask AI to configure",
  "Какую тему выбрать?": "Which theme would you like?",
  "Какое оформление Windows вам больше нравится?": "Which Windows appearance do you prefer?",
  "Тёмная": "Dark",
  "Комфортна при слабом освещении": "Comfortable in low light",
  "Светлая": "Light",
  "Чистое и яркое оформление": "A clean, bright look",
  "Назад": "Back",
  "Оставить по умолчанию": "Keep default",
  "Далее": "Next",
  "Выбрать акцентный цвет Windows?": "Choose a Windows accent color?",
  "Выберите цвет акцентов интерфейса Windows.": "Choose the accent color used in the Windows interface.",
  "Изменить цвет Windows": "Change Windows color",
  "Цвет можно будет отменить вместе с остальными настройками.": "This change can be reverted along with your other settings.",
  "Акцентный цвет": "Accent color",
  "Оставить без изменений": "Leave unchanged",
  "Показывать расширения файлов?": "Show file extensions?",
  "Выберите, показывать ли расширения файлов, например": "Choose whether to show file extensions, such as",
  "или": "or",
  ".": ".",
  "Показывать расширения файлов": "Show file extensions",
  "Так проще определить тип файла и отличить похожие файлы.": "This makes it easier to identify file types and distinguish similar files.",
  "Пропустить": "Skip",
  "Показывать скрытые файлы?": "Show hidden files?",
  "Показывать скрытые, но не системные файлы в проводнике?": "Show hidden, non-system files in File Explorer?",
  "Показывать скрытые файлы": "Show hidden files",
  "Системные защищённые файлы останутся скрытыми.": "Protected system files will remain hidden.",
  "Включить историю буфера обмена?": "Enable clipboard history?",
  "Включить историю скопированных элементов, доступную по сочетанию клавиш Win + V?": "Enable clipboard history, available with the Win + V shortcut?",
  "Включить историю буфера обмена": "Enable clipboard history",
  "Windows сохранит список недавних скопированных элементов.": "Windows will keep a list of recently copied items.",
  "Где открывать проводник?": "Where should File Explorer open?",
  "Открывать проводник в разделе «Этот компьютер» вместо быстрого доступа?": "Open File Explorer to This PC instead of Quick access?",
  "Открывать «Этот компьютер»": "Open This PC",
  "Изменится начальный раздел проводника.": "This changes the default File Explorer location.",
  "Изменить размер текста?": "Change text size?",
  "Настройте масштаб текста Windows. Снимите отметку или пропустите шаг, чтобы оставить без изменений.": "Adjust Windows text scaling. Uncheck the option or skip this step to leave it unchanged.",
  "Изменить размер текста": "Change text size",
  "Выберите масштаб от 100% до 225%.": "Choose a scale from 100% to 225%.",
  "Масштаб текста": "Text scale",
  "Изменить размер указателя?": "Change pointer size?",
  "Выберите размер указателя мыши Windows.": "Choose the size of the Windows mouse pointer.",
  "Изменить размер указателя": "Change pointer size",
  "Доступны значения от 1 до 15.": "Values from 1 to 15 are available.",
  "Размер": "Size",
  "Изменить скорость мыши?": "Change mouse speed?",
  "Настройте скорость перемещения указателя.": "Adjust pointer movement speed.",
  "Изменить скорость указателя": "Change pointer speed",
  "Доступны значения от 1 до 20.": "Values from 1 to 20 are available.",
  "Скорость": "Speed",
  "Как выровнять панель задач?": "How should the taskbar be aligned?",
  "Выберите положение значков на панели задач Windows 11.": "Choose the icon position on the Windows 11 taskbar.",
  "Изменить выравнивание": "Change alignment",
  "Проводник перезапустится для применения.": "File Explorer will restart to apply this change.",
  "По центру": "Centered",
  "Слева": "Left",
  "Как отображать поиск?": "How should Search appear?",
  "Выберите, как отображать поиск Windows.": "Choose how Windows Search is displayed.",
  "Изменить отображение поиска": "Change Search appearance",
  "Строка поиска": "Search box",
  "Только значок": "Icon only",
  "Скрыть": "Hide",
  "Изменить курсор мыши?": "Change the mouse cursor?",
  "Оставьте курсор без изменений, выберите стандартную стрелку или загрузите свой файл .cur/.ani.": "Keep the cursor as is, use the standard arrow, or choose your own .cur/.ani file.",
  "Вариант курсора": "Cursor option",
  "Не менять": "No change",
  "Стандартная стрелка Windows": "Default Windows arrow",
  "Пользовательский файл": "Custom file",
  "Файл не выбран": "No file selected",
  "Выбрать .cur или .ani": "Choose .cur or .ani",
  "Меняется только основная стрелка курсора.": "Only the main cursor arrow is changed.",
  "Настроить ночной свет?": "Set up Night light?",
  "Откройте параметры Windows, чтобы включить ночной свет, настроить его интенсивность или расписание.": "Open Windows settings to enable Night light, adjust its intensity, or set a schedule.",
  "Открыть настройки ночного света": "Open Night light settings",
  "Настроить Auto HDR?": "Set up Auto HDR?",
  "Переключите Auto HDR для совместимых игр. Функция зависит от версии Windows, дисплея и видеокарты.": "Toggle Auto HDR for compatible games. Availability depends on your Windows version, display, and graphics card.",
  "Auto HDR": "Auto HDR",
  "Состояние будет применено вместе с остальными выбранными настройками.": "This setting will be applied with your other selections.",
  "Открыть настройки HDR Windows": "Open Windows HDR settings",
  "Включить Auto HDR": "Enable Auto HDR",
  "Настроить мышь?": "Configure the mouse?",
  "Выберите основную кнопку и количество строк прокрутки. Скорость и размер указателя настраиваются на предыдущих шагах.": "Choose the primary button and scroll-line count. Pointer speed and size are configured in earlier steps.",
  "Изменить основную кнопку": "Change primary button",
  "Выберите левую или правую кнопку.": "Choose the left or right button.",
  "Основная кнопка": "Primary button",
  "Левая": "Left",
  "Правая": "Right",
  "Изменить прокрутку колёсиком": "Change wheel scrolling",
  "Сколько строк прокручивать за один шаг колёсика.": "Choose how many lines to scroll per wheel step.",
  "Строк за шаг": "Lines per step",
  "1 строка": "1 line",
  "3 строки": "3 lines",
  "5 строк": "5 lines",
  "10 строк": "10 lines",
  "Открыть дополнительные параметры Windows": "Open additional Windows settings",
  "Настроить меню «Пуск»?": "Configure the Start menu?",
  "Выберите, показывать ли недавние элементы и часто используемые приложения. Макет зависит от версии Windows 11.": "Choose whether to show recent items and frequently used apps. Layout options depend on your version of Windows 11.",
  "Изменить недавние элементы": "Change recent items",
  "Управляет показом недавно открытых элементов Windows.": "Controls whether recently opened items appear in Windows.",
  "Недавние элементы": "Recent items",
  "Показывать": "Show",
  "Изменить список приложений": "Change app list",
  "Управляет отслеживанием часто используемых приложений.": "Controls tracking of frequently used apps.",
  "Часто используемые приложения": "Frequently used apps",
  "Изменить макет «Пуска»": "Change Start layout",
  "Поддерживается в совместимых выпусках Windows 11.": "Supported on compatible editions of Windows 11.",
  "Макет": "Layout",
  "По умолчанию": "Default",
  "Больше закреплённых": "More pins",
  "Больше рекомендаций": "More recommendations",
  "Открыть параметры меню «Пуск»": "Open Start menu settings",
  "Изменить яркость?": "Change brightness?",
  "Twinkle Tray позволяет управлять яркостью совместимых мониторов и дисплеев.": "Twinkle Tray lets you control the brightness of compatible monitors and displays.",
  "Открыть страницу Twinkle Tray": "Open Twinkle Tray page",
  "Включить автопереключение темы?": "Enable automatic theme switching?",
  "Auto Dark Mode может переключать светлую и тёмную темы по расписанию. Configer не устанавливает приложение автоматически.": "Auto Dark Mode can switch between light and dark themes on a schedule. Configer does not install it automatically.",
  "Открыть загрузку Auto Dark Mode": "Open Auto Dark Mode download",
  "Добавить Rainmeter?": "Add Rainmeter?",
  "Rainmeter добавляет на рабочий стол настраиваемые виджеты и скины. Приложение загружается с официального сайта.": "Rainmeter adds customizable widgets and skins to your desktop. Download it from the official website.",
  "Открыть страницу Rainmeter": "Open Rainmeter page",
  "Добавить скин часов Mond?": "Add the Mond clock skin?",
  "Страница скина Mond для Rainmeter: часы, дата и день недели. Сначала установите Rainmeter.": "The Mond Rainmeter skin displays the time, date, and day of the week. Install Rainmeter first.",
  "Открыть страницу скина Mond": "Open Mond skin page",
  "Открыть библиотеку курсоров": "Open cursor library",
  "Изменить обои рабочего стола?": "Change the desktop wallpaper?",
  "Выберите изображение на компьютере — Configer установит его как обои после подтверждения.": "Choose an image on your computer. Configer will set it as your wallpaper after you confirm.",
  "Выбрать файл": "Choose file",
  "Найти обои на Unsplash": "Find wallpapers on Unsplash",
  "Оставить обои без изменений": "Leave wallpaper unchanged",
  "Применить выбранные настройки?": "Apply the selected settings?",
  "Настройки можно изменить здесь или вернуться к предыдущим шагам.": "You can adjust settings here or return to earlier steps.",
  "Применить настройки": "Apply settings",
  "Откатить последние настройки": "Revert the latest settings",
  "Выполняется откат настроек...": "Reverting settings...",
  "Не удалось проверить резервные копии: ": "Could not check backups: ",
  "Настройки применены, но не удалось проверить резервные копии: ": "Settings were applied, but backups could not be checked: ",
  "Windows вернула неверные сведения о версии системы.": "Windows returned invalid version information.",
  "Windows вернула неверный идентификатор резервной копии.": "Windows returned an invalid backup identifier.",
  "Нет доступных резервных копий для отката": "No backups are available to revert.",
  "Начать заново": "Start over",
  "Что вы хотите изменить?": "What would you like to change?",
  "Подключение ИИ пока не настроено.": "AI integration is not configured yet.",
  "Ваше сообщение": "Your message",
  "Опишите, что изменить...": "Describe what you would like to change...",
  "ДОПОЛНИТЕЛЬНАЯ ПРОГРАММА": "OPTIONAL APP",
  "Настроить звук?": "Configure audio?",
  "Equalizer APO — отдельная программа для настройки системного звука. Она не устанавливается автоматически.": "Equalizer APO is a separate app for configuring system audio. It is not installed automatically.",
  "Открыть загрузку Equalizer APO": "Open Equalizer APO download",
  "К результату": "View results",
  "Тема Windows": "Windows theme",
  "История буфера обмена (Win + V)": "Clipboard history (Win + V)",
  "Открывать проводник в разделе «Этот компьютер»": "Open File Explorer to This PC",
  "Недавние элементы в меню «Пуск»": "Recent items in the Start menu",
  "Макет меню «Пуск»": "Start menu layout",
  "Выравнивание панели задач": "Taskbar alignment",
  "Поиск на панели задач": "Taskbar Search",
  "Макет меню Пуск": "Start menu layout",
  "Стандартный Windows": "Default Windows",
  "Не менять": "Leave unchanged",
  "Расширения файлов": "File extensions",
  "Показывать": "Show",
  "Включить": "Enable",
  "Выключить": "Disable",
  "Состояние не удалось определить": "Could not determine current state",
  "Размер текста Windows": "Windows text size",
  "Размер указателя мыши": "Mouse pointer size",
  "Скорость указателя мыши": "Mouse pointer speed",
  "Строк прокрутки мыши за шаг": "Mouse scroll lines per step",
  "Акцентный цвет Windows": "Windows accent color",
  "Курсор мыши": "Mouse cursor",
  "Обои рабочего стола": "Desktop wallpaper",
  "Применить: ": "Apply: ",
  "Установить: ": "Set to: ",
  "Выберите файл .cur или .ani": "Choose a .cur or .ani file",
  "Стандартный курсор Windows": "Default Windows cursor",
  "Выберите файл": "Choose file",
  "Изменить файл": "Change file",
  "Изменить": "Change",
  "Убрать": "Remove",
  "Выбраны обои: ": "Wallpaper selected: ",
  "Выбран курсор: ": "Cursor selected: ",
  "Выбран файл: ": "Selected file: ",
  "Не удалось выполнить команду Windows: ": "Could not run a Windows command: ",
  "Проверьте настройки": "Review your settings",
  "Настройки изменены. Примените их или вернитесь к предыдущим шагам.": "Settings changed. Apply them or return to earlier steps.",
  "Применить изменения": "Apply changes",
  "Все параметры оставлены по умолчанию.": "All settings were left at their defaults.",
  "Применение настроек...": "Applying settings...",
  "Настройка завершена!": "Setup complete!",
  "Все выбранные настройки успешно применены.": "All selected settings were applied successfully.",
  "Не удалось воспроизвести звук: ": "Could not play audio: ",
  "Не удалось сохранить страницу: ": "Could not save page: ",
  "Не удалось выбрать изображение: ": "Could not choose image: ",
  "Не удалось выбрать курсор: ": "Could not choose cursor: ",
  "Не удалось открыть страницу: ": "Could not open page: ",
  "Не удалось применить настройки: ": "Could not apply settings: ",
  "Не удалось определить тему Windows: ": "Could not detect the Windows theme: ",
  "Не удалось определить версию Windows: ": "Could not detect the Windows version: ",
  "Не удалось определить состояние Auto HDR: ": "Could not detect the Auto HDR state: ",
  "Не удалось восстановить страницу: ": "Could not restore the page: ",
  "Не удалось выполнить откат: ": "Could not revert settings: ",
  "Ошибка интерфейса: ": "Interface error: ",
  "Окно приложения ещё не готово.": "The app window is not ready yet.",
  "Сначала выберите тему.": "Choose a theme first.",
  "Выберите файл курсора .cur или .ani.": "Choose a .cur or .ani cursor file.",
  "Переключить язык на английский": "Switch language to English",
  "Switch language to Russian": "Переключить язык на русский",
  "Отображение поиска на панели задач": "Taskbar search display",
  "Выбор курсора": "Choose cursor",
  "Основная кнопка мыши": "Primary mouse button",
  "Строк прокрутки за шаг": "Scroll lines per step",
}));

const originalText = new WeakMap();
const originalAttributes = new WeakMap();
const translatableAttributes = ["aria-label", "title", "placeholder"];

function translatedPhrase(text) {
  if (translations.has(text)) return translations.get(text);
  const dynamicPrefixes = [
    [/^Не удалось сохранить страницу: /, "Could not save page: "],
    [/^Не удалось выбрать изображение: /, "Could not choose image: "],
    [/^Не удалось выбрать курсор: /, "Could not choose cursor: "],
    [/^Не удалось открыть страницу: /, "Could not open page: "],
    [/^Не удалось применить настройки: /, "Could not apply settings: "],
    [/^Не удалось воспроизвести звук: /, "Could not play audio: "],
    [/^Не удалось определить тему Windows: /, "Could not detect the Windows theme: "],
    [/^Не удалось определить версию Windows: /, "Could not detect the Windows version: "],
    [/^Не удалось определить состояние Auto HDR: /, "Could not detect the Auto HDR state: "],
    [/^Не удалось восстановить страницу: /, "Could not restore the page: "],
    [/^Откат выполнен для резервной копии: /, "Settings reverted from backup: "],
    [/^Не удалось выполнить откат: /, "Could not revert settings: "],
    [/^Не удалось проверить резервные копии: /, "Could not check backups: "],
    [/^Настройки применены, но не удалось проверить резервные копии: /, "Settings were applied, but backups could not be checked: "],
    [/^Ошибка интерфейса: /, "Interface error: "],
    [/^Неизвестный шаг настройки: /, "Unknown setup step: "],
    [/^Выбраны обои: /, "Wallpaper selected: "],
    [/^Выбран курсор: /, "Cursor selected: "],
    [/^Выбран файл: /, "Selected file: "],
    [/^Применить: /, "Apply: "],
    [/^Установить: /, "Set to: "],
  ];
  for (const [pattern, replacement] of dynamicPrefixes) {
    const match = text.match(pattern);
    if (match) return replacement + translatedPhrase(text.slice(match[0].length));
  }
  if (text.startsWith("Настройки применены. Резервная копия: ")) {
    return text
      .replace("Настройки применены. Резервная копия: ", "Settings applied. Backup: ")
      .replace(" (включая прежние обои)", " (including the previous wallpaper)");
  }
  return text;
}

function translateTextNode(node) {
  if (node.parentElement?.closest("[data-no-translate]")) return;
  if (!originalText.has(node)) originalText.set(node, node.nodeValue);
  const source = originalText.get(node);
  if (interfaceLanguage === "ru") {
    if (node.nodeValue !== source) node.nodeValue = source;
    return;
  }
  const trimmed = source.trim();
  const leading = source.match(/^\s*/)[0];
  const trailing = source.match(/\s*$/)[0];
  const translated = translatedPhrase(trimmed);
  const value = `${leading}${translated}${trailing}`;
  if (node.nodeValue !== value) node.nodeValue = value;
}

function translateAttributes(element) {
  if (!(element instanceof Element)) return;
  if (!originalAttributes.has(element)) originalAttributes.set(element, new Map());
  const originals = originalAttributes.get(element);
  translatableAttributes.forEach((name) => {
    if (!element.hasAttribute(name)) return;
    if (!originals.has(name)) originals.set(name, element.getAttribute(name));
    const source = originals.get(name);
    const value = interfaceLanguage === "en" ? translatedPhrase(source) : source;
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  });
}

function translateTree(root) {
  if (root instanceof Text) {
    translateTextNode(root);
    return;
  }
  if (!(root instanceof Element) && root !== document) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) translateTextNode(node);
  if (root instanceof Element) translateAttributes(root);
  root.querySelectorAll?.("*").forEach(translateAttributes);
}

function applyInterfaceLanguage() {
  document.documentElement.lang = interfaceLanguage;
  languageToggle.textContent = interfaceLanguage === "ru" ? "RU" : "EN";
  translateTree(document.body);
}

const languageObserver = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.type === "characterData") translateTextNode(mutation.target);
    if (mutation.type === "attributes") translateAttributes(mutation.target);
    mutation.addedNodes.forEach(translateTree);
  });
});
languageObserver.observe(document.body, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: translatableAttributes,
});
applyInterfaceLanguage();

function playSound(audio) {
  if (!soundEnabled) return;
  audio.currentTime = 0;
  const playback = audio.play();
  if (playback) {
    playback.catch((error) => {
      if (audio === startupAudio && error.name === "NotAllowedError") {
        startupSoundPending = true;
        return;
      }
      soundError = `Не удалось воспроизвести звук: ${error.message || error}`;
      status.textContent = soundError;
    });
  }
}

function playPageTransitionSound() {
  if (!soundEnabled) return;
  startupSoundPending = false;
  playSound(transitionAudio);
}

function updateSoundToggle() {
  soundToggle.setAttribute("aria-label", soundEnabled ? "Выключить звук" : "Включить звук");
  soundToggle.setAttribute("title", soundEnabled ? "Выключить звук" : "Включить звук");
  soundToggle.setAttribute("aria-pressed", String(!soundEnabled));
  soundToggle.classList.toggle("is-muted", !soundEnabled);
}

updateSoundToggle();

function savePage(name) {
  pageSaveQueue = pageSaveQueue.then(async () => {
    try {
      await window.pywebview.api.save_last_page(name);
    } catch (error) {
      status.textContent = `Не удалось сохранить страницу: ${error.message || error}`;
    }
  });
}

function configureWindowsFeatures(supportsWindows11) {
  supportsWindows11Features = supportsWindows11;
  wizardSteps = allWizardSteps.filter(
    (name) => supportsWindows11Features || !windows11OnlyPages.has(name),
  );
  progressBar.setAttribute("aria-valuemax", wizardSteps.length);
  document.getElementById("windows-11-start-layout").hidden =
    !supportsWindows11Features;
  const activePage = pages.find((page) => page.classList.contains("active"));
  if (
    activePage
    && windows11OnlyPages.has(activePage.dataset.page)
    && !supportsWindows11Features
  ) {
    showPage(activePage.dataset.page, false, 1);
  }
}

function renderWindowsVersionInfo() {
  if (!detectedWindowsVersion) {
    windowsVersionInfoElement.textContent =
      interfaceLanguage === "ru"
        ? "Не удалось определить версию Windows."
        : "Could not determine the Windows version.";
  } else {
    const buildLabel = interfaceLanguage === "ru" ? "сборка" : "build";
    windowsVersionInfoElement.textContent =
      `${interfaceLanguage === "ru" ? "Версия системы" : "System version"}: `
      + `${detectedWindowsVersion.name}, ${buildLabel} ${detectedWindowsVersion.build}.`;
  }
  windowsVersionInfoElement.hidden = false;
}

function resolvePageTarget(name, direction) {
  if (supportsWindows11Features || !windows11OnlyPages.has(name)) return name;
  const activePage = pages.find((page) => page.classList.contains("active"));
  let currentIndex = allWizardSteps.indexOf(activePage?.dataset.page);
  if (currentIndex < 0) {
    currentIndex = allWizardSteps.indexOf(name) - direction;
  }
  for (
    let index = currentIndex + direction;
    index >= 0 && index < allWizardSteps.length;
    index += direction
  ) {
    const candidate = allWizardSteps[index];
    if (wizardSteps.includes(candidate)) return candidate;
  }
  return direction > 0 ? "summary" : "welcome";
}

async function updateRollbackButton() {
  const planId = await window.pywebview.api.get_latest_rollback_plan();
  if (planId !== null && typeof planId !== "string") {
    throw new Error("Windows вернула неверный идентификатор резервной копии.");
  }
  rollbackButton.hidden = !planId;
  rollbackButton.disabled = !ready || applying || !planId;
}

function showPage(name, persist = true, direction = 1) {
  name = resolvePageTarget(name, direction);
  const targetPage = pages.find((page) => page.dataset.page === name);
  if (!targetPage) {
    status.textContent = `Неизвестный шаг настройки: ${name}`;
    return;
  }
  if (persist && restoringProgress) navigatedDuringRestore = true;
  const previousPage = pages.find((page) => page.classList.contains("active"));

  pages.forEach((page) => {
    const active = page === targetPage;
    page.hidden = !active
      || (windows11OnlyPages.has(page.dataset.page) && !supportsWindows11Features);
    page.classList.toggle("active", active);
  });
  githubLink.hidden = name !== "welcome" && name !== "summary";
  windowElement.classList.toggle("has-github-link", !githubLink.hidden);

  const step = wizardSteps.indexOf(name);
  const isWizardStep = step !== -1;
  stepIndicator.hidden = !isWizardStep;
  if (isWizardStep) {
    stepCounter.textContent = `${step + 1}/${wizardSteps.length}`;
    progressFill.style.width = `${((step + 1) / wizardSteps.length) * 100}%`;
    progressBar.setAttribute("aria-valuenow", step + 1);
  }
  status.textContent = "";
  if (name === "summary") renderSummary();
  if (name === "wallpaper") updateWallpaperName();
  if (persist && previousPage && previousPage !== targetPage) playPageTransitionSound();
  if (persist && ready) savePage(name);
}

function selectedSettings() {
  const theme = themeInputs.find((input) => input.checked)?.value;
  const settings = theme ? [theme] : [];
  const values = {};
  if (
    autoHdrInitial !== null
    && autoHdrInput.checked !== autoHdrInitial
  ) {
    settings.push("auto_hdr");
    values.auto_hdr = autoHdrInput.checked;
  }
  if (document.getElementById("show-extensions").checked) {
    settings.push("show_extensions");
  }
  systemSettings.forEach(([inputId, , tweakId]) => {
    if (document.getElementById(inputId).checked) settings.push(tweakId);
  });
  customizableSettings.forEach((setting) => {
    if (!document.getElementById(setting.enabledId).checked) return;
    settings.push(setting.id);
    const value = document.getElementById(setting.valueId).value;
    if (setting.type === "color") {
      values[setting.id] = Number.parseInt(`FF${value.slice(1)}`, 16);
    } else {
      values[setting.id] = setting.valueAsString ? value : Number(value);
    }
  });
  const cursorMode = document.getElementById("cursor-mode").value;
  if (cursorMode !== "unchanged") {
    settings.push("custom_cursor");
    values.custom_cursor = cursorMode === "standard"
      ? "__windows_default__"
      : selectedCursor;
  }
  return { ids: settings, values };
}

function settingRow(label, control, description) {
  const item = document.createElement("li");
  const editor = document.createElement("div");
  editor.className = "setting-editor";
  const text = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = label;
  let detail;
  text.append(title);
  if (description) {
    detail = document.createElement("small");
    detail.className = "setting-value";
    detail.textContent = description;
    text.append(detail);
  }
  editor.append(text, control);
  item.append(editor);
  settingsList.append(item);
  return detail;
}

function renderSummary() {
  settingsList.replaceChildren();

  const theme = themeInputs.find((input) => input.checked)?.value;
  const themeGroup = document.createElement("div");
  themeGroup.className = "theme-choice-group";
  themeGroup.setAttribute("role", "group");
  themeGroup.setAttribute("aria-label", "Тема Windows");
  [
    ["unchanged", "Не менять"],
    ["dark_theme", "Тёмная"],
    ["light_theme", "Светлая"],
  ].forEach(([value, label]) => {
    const choice = document.createElement("button");
    choice.className = "theme-choice";
    choice.type = "button";
    choice.textContent = label;
    choice.disabled = applying;
    choice.setAttribute(
      "aria-pressed",
      String(theme ? value === theme : value === "unchanged"),
    );
    choice.addEventListener("click", () => {
      themeInputs.forEach((input) => {
        input.checked = value !== "unchanged" && input.value === value;
      });
      markSettingsChanged();
      renderSummary();
    });
    themeGroup.append(choice);
  });
  settingRow("Тема Windows", themeGroup);

  const extensionsToggle = document.createElement("input");
  extensionsToggle.type = "checkbox";
  extensionsToggle.checked = document.getElementById("show-extensions").checked;
  extensionsToggle.disabled = applying;
  extensionsToggle.setAttribute("aria-label", "Показывать расширения файлов");
  extensionsToggle.addEventListener("change", () => {
    document.getElementById("show-extensions").checked = extensionsToggle.checked;
    markSettingsChanged();
    renderSummary();
  });
  settingRow(
    "Расширения файлов",
    extensionsToggle,
    extensionsToggle.checked ? "Показывать" : "Оставить без изменений",
  );

  systemSettings.forEach(([inputId, label]) => {
    const source = document.getElementById(inputId);
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = source.checked;
    toggle.disabled = applying;
    toggle.setAttribute("aria-label", label);
    toggle.addEventListener("change", () => {
      source.checked = toggle.checked;
      markSettingsChanged();
      renderSummary();
    });
    settingRow(label, toggle, toggle.checked ? "Включить" : "Не менять");
  });

  const autoHdrToggle = document.createElement("input");
  autoHdrToggle.type = "checkbox";
  autoHdrToggle.checked = autoHdrInput.checked;
  autoHdrToggle.disabled = applying || autoHdrInitial === null;
  autoHdrToggle.setAttribute("aria-label", "Включить Auto HDR");
  autoHdrToggle.addEventListener("change", () => {
    autoHdrInput.checked = autoHdrToggle.checked;
    markSettingsChanged();
    renderSummary();
  });
  settingRow(
    "Auto HDR",
    autoHdrToggle,
    autoHdrInitial === null
      ? "Состояние не удалось определить"
      : autoHdrToggle.checked === autoHdrInitial
        ? "Не менять"
        : autoHdrToggle.checked ? "Включить" : "Выключить",
  );

  customizableSettings.forEach((setting) => {
    const sourceToggle = document.getElementById(setting.enabledId);
    const sourceValue = document.getElementById(setting.valueId);
    const control = document.createElement("div");
    control.className = "editor-actions";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = sourceToggle.checked;
    toggle.disabled = applying;
    toggle.setAttribute("aria-label", `Применить: ${setting.label}`);
    const valueControl = document.createElement(
      setting.type === "range" || setting.type === "color" ? "input" : "select",
    );
    valueControl.disabled = applying || !toggle.checked;
    valueControl.setAttribute("aria-label", setting.label);
    if (setting.type === "range") {
      valueControl.type = "range";
      valueControl.min = setting.min;
      valueControl.max = setting.max;
      valueControl.step = setting.step;
      valueControl.value = sourceValue.value;
      const output = document.createElement("span");
      output.className = "setting-value";
      output.textContent = `${sourceValue.value}${setting.unit || ""}`;
      control.append(toggle, valueControl, output);
      valueControl.addEventListener("input", () => {
        sourceValue.value = valueControl.value;
        output.textContent = `${valueControl.value}${setting.unit || ""}`;
        detail.textContent = `Установить: ${output.textContent}`;
        markSettingsChanged();
      });
    } else if (setting.type === "color") {
      valueControl.type = "color";
      valueControl.value = sourceValue.value;
      const output = document.createElement("span");
      output.className = "setting-value";
      output.textContent = sourceValue.value;
      control.append(toggle, valueControl, output);
      valueControl.addEventListener("input", () => {
        sourceValue.value = valueControl.value;
        output.textContent = valueControl.value;
        detail.textContent = `Установить: ${valueControl.value}`;
        updateAccentColor();
        markSettingsChanged();
      });
    } else {
      setting.choices.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = value === sourceValue.value;
        valueControl.append(option);
      });
      control.append(toggle, valueControl);
      valueControl.addEventListener("change", () => {
        sourceValue.value = valueControl.value;
        detail.textContent = `Установить: ${valueControl.selectedOptions[0].textContent}`;
        markSettingsChanged();
      });
    }
    const currentDescription = () => {
      if (!toggle.checked) return "Не менять";
      if (setting.type === "range") {
        return `Установить: ${valueControl.value}${setting.unit || ""}`;
      }
      if (setting.type === "color") {
        return `Установить: ${valueControl.value}`;
      }
      return `Установить: ${valueControl.selectedOptions[0].textContent}`;
    };
    const detail = settingRow(setting.label, control, currentDescription());
    toggle.addEventListener("change", () => {
      sourceToggle.checked = toggle.checked;
      valueControl.disabled = applying || !toggle.checked;
      detail.textContent = currentDescription();
      markSettingsChanged();
    });
  });

  const cursorActions = document.createElement("div");
  cursorActions.className = "editor-actions";
  const cursorMode = document.createElement("select");
  cursorMode.setAttribute("aria-label", "Выбор курсора");
  [
    ["unchanged", "Не менять"],
    ["standard", "Стандартный Windows"],
    ["custom", "Пользовательский файл"],
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === document.getElementById("cursor-mode").value;
    cursorMode.append(option);
  });
  cursorMode.disabled = applying;
  cursorMode.addEventListener("change", () => {
    document.getElementById("cursor-mode").value = cursorMode.value;
    updateCursorName();
    markSettingsChanged();
    renderSummary();
  });
  cursorActions.append(cursorMode);
  if (cursorMode.value === "custom") {
    const chooseCursorButton = document.createElement("button");
    chooseCursorButton.className = "secondary";
    chooseCursorButton.type = "button";
    chooseCursorButton.textContent = selectedCursor ? "Изменить файл" : "Выбрать файл";
    chooseCursorButton.disabled = applying || !ready;
    chooseCursorButton.addEventListener("click", chooseCursor);
    cursorActions.append(chooseCursorButton);
  }
  settingRow(
    "Курсор мыши",
    cursorActions,
    cursorMode.value === "custom"
      ? (selectedCursor ? fileName(selectedCursor) : "Выберите файл .cur или .ani")
      : cursorMode.value === "standard" ? "Стандартный курсор Windows" : "Не менять",
  );

  const wallpaperActions = document.createElement("div");
  wallpaperActions.className = "editor-actions";
  const chooseButton = document.createElement("button");
  chooseButton.className = "secondary";
  chooseButton.type = "button";
  chooseButton.textContent = selectedWallpaper ? "Изменить" : "Выбрать файл";
  chooseButton.disabled = applying || !ready;
  chooseButton.addEventListener("click", chooseWallpaper);
  wallpaperActions.append(chooseButton);
  if (selectedWallpaper) {
    const clearButton = document.createElement("button");
    clearButton.className = "secondary";
    clearButton.type = "button";
    clearButton.textContent = "Убрать";
    clearButton.disabled = applying;
    clearButton.addEventListener("click", () => {
      selectedWallpaper = null;
      markSettingsChanged();
      renderSummary();
    });
    wallpaperActions.append(clearButton);
  }
  settingRow(
    "Обои рабочего стола",
    wallpaperActions,
    selectedWallpaper ? fileName(selectedWallpaper) : "Оставить без изменений",
  );

  applyButton.disabled = !ready || applying;
  translateTree(settingsList);
}

function markSettingsChanged() {
  if (!completed) return;
  completed = false;
  document.getElementById("summary-title").textContent = "Проверьте настройки";
  document.getElementById("summary-description").textContent =
    "Настройки изменены. Примените их или вернитесь к предыдущим шагам.";
  applyButton.hidden = false;
  applyButton.textContent = "Применить изменения";
  status.textContent = "";
}

function startOver() {
  if (applying) return;
  themeInputs.forEach((input) => {
    input.checked = false;
  });
  document.getElementById("show-extensions").checked = true;
  systemSettings.forEach(([inputId]) => {
    document.getElementById(inputId).checked = false;
  });
  customizableSettings.forEach((setting) => {
    document.getElementById(setting.enabledId).checked = false;
    document.getElementById(setting.valueId).value = setting.defaultValue;
    document.getElementById(setting.valueId).disabled = true;
  });
  document.getElementById("cursor-mode").value = "unchanged";
  if (autoHdrInitial !== null) autoHdrInput.checked = autoHdrInitial;
  selectedWallpaper = null;
  selectedCursor = null;
  completed = false;
  document.getElementById("summary-title").textContent = "Проверьте настройки";
  document.getElementById("summary-description").textContent =
    "Настройки можно изменить здесь или вернуться к предыдущим шагам.";
  applyButton.hidden = false;
  applyButton.textContent = "Применить настройки";
  updateWallpaperName();
  updateCursorName();
  updateRangeLabels();
  updateAccentColor();
  showPage("welcome");
}

function fileName(path) {
  return path.split(/[\\/]/).pop();
}

function updateWallpaperName() {
  document.getElementById("wallpaper-name").textContent = selectedWallpaper
    ? `Выбран файл: ${fileName(selectedWallpaper)}`
    : "Файл не выбран";
}

function updateCursorName() {
  document.getElementById("cursor-name").textContent = selectedCursor
    ? `Выбран файл: ${fileName(selectedCursor)}`
    : "Файл не выбран";
  document.getElementById("cursor-button").disabled =
    applying || document.getElementById("cursor-mode").value !== "custom";
}

function updateRangeLabels() {
  customizableSettings.forEach((setting) => {
    if (setting.type !== "range") return;
    const value = document.getElementById(setting.valueId).value;
    document.getElementById(`${setting.valueId}-value`).textContent =
      `${value}${setting.unit || ""}`;
  });
}

function updateAccentColor() {
  document.querySelector(".window").style.setProperty(
    "--accent-color",
    document.getElementById("accent-color").value,
  );
}

async function chooseWallpaper() {
  if (!ready || applying) return;
  try {
    const path = await window.pywebview.api.choose_wallpaper();
    if (path) {
      selectedWallpaper = path;
      markSettingsChanged();
      status.textContent = `Выбраны обои: ${fileName(path)}`;
      updateWallpaperName();
      renderSummary();
    }
  } catch (error) {
    status.textContent = `Не удалось выбрать изображение: ${error.message || error}`;
  }
}

async function chooseCursor() {
  if (!ready || applying) return;
  try {
    const path = await window.pywebview.api.choose_cursor();
    if (path) {
      selectedCursor = path;
      markSettingsChanged();
      updateCursorName();
      renderSummary();
      status.textContent = `Выбран курсор: ${fileName(path)}`;
    }
  } catch (error) {
    status.textContent = `Не удалось выбрать курсор: ${error.message || error}`;
  }
}

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.next === "accent-color" && !themeInputs.some((input) => input.checked)) {
      status.textContent = "Сначала выберите тему.";
      return;
    }
    showPage(button.dataset.next, true, 1);
  });
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.back, true, -1));
});

document.querySelectorAll("[data-skip]").forEach((button) => {
  button.addEventListener("click", () => {
    const currentPage = button.closest(".page").dataset.page;
    const tweakIdsByPage = {
      "text-scale": ["text_scale"],
      "cursor-size": ["cursor_size"],
      "mouse-speed": ["mouse_speed"],
      "mouse-settings": ["mouse_primary_button", "mouse_wheel_lines"],
      "taskbar-alignment": ["taskbar_alignment"],
      "taskbar-search": ["taskbar_search"],
      "start-menu": ["start_recent_items", "start_track_apps", "start_layout"],
      "accent-color": ["accent_color"],
    };
    const tweakIds = tweakIdsByPage[currentPage] || [];
    tweakIds.forEach((tweakId) => {
      const setting = customizableSettings.find((item) => item.id === tweakId);
      document.getElementById(setting.enabledId).checked = false;
      document.getElementById(setting.valueId).value = setting.defaultValue;
      document.getElementById(setting.valueId).disabled = true;
      if (setting.type === "color") updateAccentColor();
    });

    switch (currentPage) {
      case "theme":
        themeInputs.forEach((input) => {
          input.checked = false;
        });
        break;
      case "extensions":
        document.getElementById("show-extensions").checked = false;
        break;
      case "hidden-files":
        document.getElementById("show-hidden-files").checked = false;
        break;
      case "clipboard":
        document.getElementById("clipboard-history").checked = false;
        break;
      case "this-pc":
        document.getElementById("explorer-this-pc").checked = false;
        break;
      case "cursor":
        document.getElementById("cursor-mode").value = "unchanged";
        selectedCursor = null;
        updateCursorName();
        break;
      case "auto-hdr":
        if (autoHdrInitial !== null) autoHdrInput.checked = autoHdrInitial;
        break;
      case "wallpaper":
        selectedWallpaper = null;
        updateWallpaperName();
        break;
    }

    markSettingsChanged();
    updateRangeLabels();
    const currentStep = wizardSteps.indexOf(currentPage);
    showPage(wizardSteps[currentStep + 1] || "summary");
  });
});

document.querySelectorAll("[data-external]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!ready) return;
    try {
      status.textContent = await window.pywebview.api.open_external_page(
        button.dataset.external,
      );
    } catch (error) {
      status.textContent = `Не удалось открыть страницу: ${error.message || error}`;
    }
  });
});

document.getElementById("wallpaper-button").addEventListener("click", chooseWallpaper);
document.getElementById("cursor-button").addEventListener("click", chooseCursor);
document.getElementById("cursor-mode").addEventListener("change", () => {
  updateCursorName();
  markSettingsChanged();
  renderSummary();
});
document.getElementById("start-over-button").addEventListener("click", startOver);

rollbackButton.addEventListener("click", async () => {
  if (!ready || applying) return;
  const message = interfaceLanguage === "ru"
    ? "Откатить последние настройки Windows? Это вернёт значения из сохранённой резервной копии."
    : "Revert the latest Windows settings? This restores values from the saved backup.";
  if (!window.confirm(message)) return;

  rollbackButton.disabled = true;
  try {
    status.textContent = interfaceLanguage === "ru"
      ? "Выполняется откат настроек..."
      : "Reverting settings...";
    status.textContent = await window.pywebview.api.revert_latest_settings();
  } catch (error) {
    status.textContent = `Не удалось выполнить откат: ${error.message || error}`;
  } finally {
    try {
      await updateRollbackButton();
    } catch (error) {
      rollbackButton.hidden = true;
      status.textContent = `Не удалось проверить резервные копии: ${error.message || error}`;
    }
  }
});

applyButton.addEventListener("click", async () => {
  if (!ready || applying) return;
  const selection = selectedSettings();
  if (
    document.getElementById("cursor-mode").value === "custom"
    && !selectedCursor
  ) {
    status.textContent = "Выберите файл курсора .cur или .ani.";
    return;
  }
  if (!selection.ids.length && !selectedWallpaper) {
    completed = true;
    document.getElementById("summary-title").textContent = "Настройка завершена!";
    document.getElementById("summary-description").textContent =
      "Все параметры оставлены по умолчанию.";
    applyButton.hidden = true;
    status.textContent = "Настройка завершена!";
    return;
  }
  applying = true;
  document.querySelectorAll("button, input, select").forEach((control) => {
    control.disabled = true;
  });
  status.textContent = "Применение настроек...";
  try {
    const result = await window.pywebview.api.apply_settings(
      selection.ids,
      selectedWallpaper,
      Object.keys(selection.values).length ? selection.values : null,
    );
    completed = true;
    document.getElementById("summary-title").textContent = "Настройка завершена!";
    document.getElementById("summary-description").textContent = result;
    applyButton.hidden = true;
    status.textContent = "Все выбранные настройки успешно применены.";
    try {
      await updateRollbackButton();
    } catch (error) {
      status.textContent =
        `Настройки применены, но не удалось проверить резервные копии: ${error.message || error}`;
    }
  } catch (error) {
    status.textContent = `Не удалось применить настройки: ${error.message || error}`;
  } finally {
    applying = false;
    document.querySelectorAll("button, input, select").forEach((control) => {
      control.disabled = false;
    });
    customizableSettings.forEach((setting) => {
      document.getElementById(setting.valueId).disabled =
        !document.getElementById(setting.enabledId).checked;
    });
    autoHdrInput.disabled = autoHdrInitial === null;
    updateCursorName();
    renderSummary();
    if (completed) applyButton.hidden = true;
  }
});

document.getElementById("appearance-toggle").addEventListener("click", () => {
  windowElement.dataset.theme = windowElement.dataset.theme === "light" ? "dark" : "light";
});

languageToggle.addEventListener("click", () => {
  interfaceLanguage = interfaceLanguage === "ru" ? "en" : "ru";
  applyInterfaceLanguage();
  renderWindowsVersionInfo();
  renderSummary();
});

autoHdrInput.addEventListener("change", markSettingsChanged);

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) {
    startupAudio.pause();
    transitionAudio.pause();
    startupSoundPending = false;
  } else if (startupSoundPending) {
    startupSoundPending = false;
    playSound(startupAudio);
  }
  updateSoundToggle();
});

themeInputs.forEach((input) => input.addEventListener("change", () => {
  markSettingsChanged();
  renderSummary();
}));
document.getElementById("show-extensions").addEventListener("change", () => {
  markSettingsChanged();
  renderSummary();
});
systemSettings.forEach(([inputId]) => {
  document.getElementById(inputId).addEventListener("change", () => {
    markSettingsChanged();
    renderSummary();
  });
});
customizableSettings.forEach((setting) => {
  const enabled = document.getElementById(setting.enabledId);
  const value = document.getElementById(setting.valueId);
  enabled.addEventListener("change", () => {
    value.disabled = !enabled.checked;
    markSettingsChanged();
  });
  value.addEventListener("input", () => {
    updateRangeLabels();
    if (setting.type === "color") updateAccentColor();
    markSettingsChanged();
  });
  value.addEventListener("change", () => {
    markSettingsChanged();
  });
});

window.addEventListener("pywebviewready", async () => {
  ready = true;
  renderSummary();
  const startupErrors = [];
  playSound(startupAudio);

  try {
    const version = await window.pywebview.api.get_windows_version();
    if (
      typeof version?.name !== "string"
      || !Number.isInteger(version.build)
      || typeof version.supports_windows_11_features !== "boolean"
    ) {
      throw new Error("Windows вернула неверные сведения о версии системы.");
    }
    detectedWindowsVersion = version;
    configureWindowsFeatures(version.supports_windows_11_features);
  } catch (error) {
    configureWindowsFeatures(false);
    startupErrors.push(`Не удалось определить версию Windows: ${error.message || error}`);
  }
  renderWindowsVersionInfo();

  try {
    await updateRollbackButton();
  } catch (error) {
    startupErrors.push(`Не удалось проверить резервные копии: ${error.message || error}`);
  }

  try {
    const windowsTheme = await window.pywebview.api.get_windows_theme();
    if (windowsTheme !== "light" && windowsTheme !== "dark") {
      throw new Error(`Неизвестная тема Windows: ${windowsTheme}`);
    }
    document.querySelector(".window").dataset.theme = windowsTheme;
  } catch (error) {
    startupErrors.push(`Не удалось определить тему Windows: ${error.message || error}`);
  }

  try {
    const autoHdrEnabled = await window.pywebview.api.get_auto_hdr_enabled();
    if (typeof autoHdrEnabled !== "boolean") {
      throw new Error("Windows вернула неизвестное состояние Auto HDR");
    }
    autoHdrInitial = autoHdrEnabled;
    autoHdrInput.checked = autoHdrEnabled;
    autoHdrInput.disabled = false;
  } catch (error) {
    autoHdrInput.disabled = true;
    startupErrors.push(`Не удалось определить состояние Auto HDR: ${error.message || error}`);
  }

  try {
    const savedPage = await window.pywebview.api.get_last_page();
    if (!pages.some((page) => page.dataset.page === savedPage)) {
      throw new Error(`Неизвестная сохранённая страница: ${savedPage}`);
    }
    if (!navigatedDuringRestore) {
      const restoredPage = resolvePageTarget(savedPage, 1);
      showPage(restoredPage, false);
      if (restoredPage !== savedPage) navigatedDuringRestore = true;
    }
  } catch (error) {
    startupErrors.push(`Не удалось восстановить страницу: ${error.message || error}`);
  } finally {
    restoringProgress = false;
    if (navigatedDuringRestore) {
      const activePage = pages.find((page) => page.classList.contains("active"));
      if (activePage) savePage(activePage.dataset.page);
    }
  }
  status.textContent = startupErrors.length
    ? startupErrors.join(" ")
    : soundError;
  renderSummary();
});

window.addEventListener("error", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.message}`;
});

window.addEventListener("unhandledrejection", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.reason?.message || event.reason}`;
});
