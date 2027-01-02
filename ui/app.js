const status = document.getElementById("status");
const windowElement = document.querySelector(".window");
const pages = [...document.querySelectorAll(".page")];
const githubLink = document.getElementById("github-link");
const soundToggle = document.getElementById("sound-toggle");
const languageToggle = document.getElementById("language-toggle");
const startupAudio = document.getElementById("startup-audio");
const transitionAudio = document.getElementById("transition-audio");
const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
const themePreview = document.getElementById("theme-preview");
const themePreviewLabel = document.getElementById("theme-preview-label");
const mouseSpeedPreview = document.getElementById("mouse-speed-preview");
const taskbarPreviewIcons = document.getElementById("taskbar-preview-icons");
const brightnessPreview = document.getElementById("brightness-preview");
const brightnessPreviewLevel = document.getElementById("brightness-preview-level");
const textScalePreviewText = document.getElementById("text-scale-preview-text");
const cursorPreview = document.getElementById("cursor-preview");
const nightLightIntensity = document.getElementById("night-light-intensity");
const nightLightPreview = document.getElementById("night-light-preview");
const hdrComparison = document.getElementById("hdr-comparison");
const hdrComparisonPosition = document.getElementById("hdr-comparison-position");
const settingsList = document.getElementById("settings-list");
const autoHdrInput = document.getElementById("auto-hdr-enabled");
const explorerQuickAccessInput = document.getElementById("explorer-quick-access-enabled");
const explorerFolderInputs = [
  ...document.querySelectorAll("[data-quick-access-folder]"),
];
const stepIndicator = document.getElementById("step-indicator");
const sectionIntro = document.getElementById("section-intro");
const sectionIntroTitle = document.getElementById("section-intro-title");
const progressFill = document.getElementById("progress-fill");
const stepCounter = document.getElementById("step-counter");
const rollbackButton = document.getElementById("rollback-button");
const wizardUtilityActions = document.getElementById("wizard-utility-actions");
const sectionNavigationSelect = document.getElementById("section-navigation");
const openSectionButton = document.getElementById("open-section-button");
const windowsVersionInfoElement = document.getElementById("windows-version-info");
const aiModelSelect = document.getElementById("ai-model");
const aiModelStatus = document.getElementById("ai-model-status");
const aiInstallOllamaButton = document.getElementById("ai-install-ollama");
const aiInstallProgress = document.getElementById("ai-install-progress");
const aiDownloadModelButton = document.getElementById("ai-download-model");
const aiModelDownloadProgress = document.getElementById("ai-model-download-progress");
const aiRefreshModelsButton = document.getElementById("ai-refresh-models");
const aiMessageInput = document.getElementById("chat-message");
const aiGenerateButton = document.getElementById("ai-generate");
const aiProgress = document.getElementById("ai-progress");
const aiProgressText = document.getElementById("ai-progress-text");
const aiStatus = document.getElementById("ai-status");
const aiRecommendationPanel = document.getElementById("ai-recommendation");
const aiRecommendationSummary = document.getElementById("ai-recommendation-summary");
const aiChangeList = document.getElementById("ai-change-list");
const aiApplyButton = document.getElementById("ai-apply");
const aiDiscardButton = document.getElementById("ai-discard");
const aiResult = document.getElementById("ai-result");
const aiResultSummary = document.getElementById("ai-result-summary");
const aiResultBackup = document.getElementById("ai-result-backup");
const aiSummaryResult = document.getElementById("ai-summary-result");
const aiSummaryDismissButton = document.getElementById("ai-summary-dismiss");
const aiSummaryResultSummary = document.getElementById("ai-summary-result-summary");
const aiSummaryChangeList = document.getElementById("ai-summary-change-list");
const aiSummaryResultBackup = document.getElementById("ai-summary-result-backup");
const allWizardSteps = [
  "theme",
  "accent-color",
  "brightness",
  "night-light",
  "auto-hdr",
  "text-scale",
  "wallpaper",
  "auto-theme",
  "rainmeter",
  "rainmeter-skin",
  "extensions",
  "hidden-files",
  "this-pc",
  "explorer-quick-access",
  "clipboard",
  "cursor-size",
  "cursor",
  "mouse-speed",
  "mouse-settings",
  "taskbar-alignment",
  "taskbar-search",
  "start-menu",
  "sound-settings",
  "equalizer",
];
const wizardSections = {
  theme: "Экран и оформление",
  "accent-color": "Экран и оформление",
  brightness: "Экран и оформление",
  "night-light": "Экран и оформление",
  "auto-hdr": "Экран и оформление",
  "text-scale": "Экран и оформление",
  wallpaper: "Экран и оформление",
  "auto-theme": "Экран и оформление",
  rainmeter: "Экран и оформление",
  "rainmeter-skin": "Экран и оформление",
  extensions: "Проводник",
  "hidden-files": "Проводник",
  "this-pc": "Проводник",
  "explorer-quick-access": "Проводник",
  clipboard: "Буфер обмена",
  "cursor-size": "Курсор",
  cursor: "Курсор",
  "mouse-speed": "Мышь",
  "mouse-settings": "Мышь",
  "taskbar-alignment": "Панель задач",
  "taskbar-search": "Панель задач",
  "start-menu": "Меню «Пуск»",
  "sound-settings": "Звук",
  equalizer: "Звук",
};
let wizardSteps = [...allWizardSteps];
let supportsWindows11Features = true;
let detectedWindowsVersion = null;
let explorerQuickAccessAvailable = false;
let initialExplorerFolderIds = [];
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
let autoHdrInitial = null;
let windowsDefaultTheme = windowElement.dataset.theme === "dark" ? "dark" : "light";
let selectedWallpaper = null;
let selectedCursor = null;
let restoringProgress = true;
let navigatedDuringRestore = false;
let pageSaveQueue = Promise.resolve();
let liveUpdateQueue = Promise.resolve();
let liveUpdateTimer = null;
let currentLivePlanIds = [];
const touchedTweaks = new Set();
let soundEnabled = true;
let startupSoundPending = false;
let soundError = "";
let interfaceLanguage = "ru";
let aiProfiles = [];
let aiInstalledModels = [];
let aiOllamaAvailable = false;
let aiOllamaInstalled = false;
let aiOptionsLoaded = false;
let aiOptionsResolved = false;
let aiBusy = false;
let aiDownloading = false;
let aiInstalling = false;
let aiRecommendation = null;
let aiProgressTimer = null;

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
  "Выберите светлую или тёмную тему. Если оставить без выбора, сохранится тема Windows по умолчанию.": "Choose a light or dark theme. If you leave it unselected, the default Windows theme will be kept.",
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
  "Какие папки закрепить?": "Which folders should be pinned?",
  "Выберите папки для быстрого доступа в проводнике. Другие папки, закреплённые вручную, останутся нетронутыми.": "Choose folders for File Explorer Quick access. Other folders pinned manually will remain untouched.",
  "Изменить папки быстрого доступа": "Change Quick Access folders",
  "Без отметки Configer ничего не изменит.": "Configer will make no changes unless this is checked.",
  "Рабочий стол": "Desktop",
  "Документы": "Documents",
  "Загрузки": "Downloads",
  "Музыка": "Music",
  "Изображения": "Pictures",
  "Видео": "Videos",
  "Папки быстрого доступа": "Quick Access folders",
  "Не закреплять ни одну из этих папок": "Do not pin any of these folders",
  "Изменить размер текста?": "Change text size?",
  "Настройте масштаб текста Windows. Изменение применится при нажатии «Далее».": "Adjust Windows text scaling. The change is applied when you select Next.",
  "Изменить размер текста": "Change text size",
  "Выберите масштаб от 100% до 225%.": "Choose a scale from 100% to 225%.",
  "Масштаб текста": "Text scale",
  "Выбранный цвет": "Selected color",
  "Пример кнопки": "Button preview",
  "Изменить размер указателя?": "Change pointer size?",
  "Выберите размер указателя мыши Windows. Изменение применится при нажатии «Далее».": "Choose the size of the Windows mouse pointer. The change is applied when you select Next.",
  "Изменить размер указателя": "Change pointer size",
  "Доступны значения от 1 до 15.": "Values from 1 to 15 are available.",
  "Размер": "Size",
  "Изменить скорость мыши?": "Change mouse speed?",
  "Настройте скорость перемещения указателя. Изменение применится при нажатии «Далее».": "Adjust pointer movement speed. The change is applied when you select Next.",
  "Изменить скорость указателя": "Change pointer speed",
  "Доступны значения от 1 до 20.": "Values from 1 to 20 are available.",
  "Скорость": "Speed",
  "Так меняется скорость движения указателя": "See how pointer speed changes",
  "Как выровнять панель задач?": "How should the taskbar be aligned?",
  "Выберите положение значков на панели задач Windows 11. Вы увидите пример ниже.": "Choose the icon position on the Windows 11 taskbar. See the preview below.",
  "Изменить выравнивание": "Change alignment",
  "Выбранное положение применяется без открытия окна Проводника.": "The selected position is applied without opening a File Explorer window.",
  "По центру": "Centered",
  "Слева": "Left",
  "Предпросмотр панели задач Windows 11": "Windows 11 taskbar preview",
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
  "Предпросмотр яркости": "Brightness preview",
  "Уровень в предпросмотре": "Preview level",
  "Ползунок показывает эффект; для изменения яркости откройте Twinkle Tray.": "This slider is a preview; open Twinkle Tray to change your display brightness.",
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
  "Дополнительные действия": "More actions",
  "Завершить настройку — остальное не менять": "Finish setup — leave everything else unchanged",
  "Начать заново и отменить изменения": "Start over and revert changes",
  "Перейти к настройке с ИИ": "Continue setup with AI",
  "Донастроить с ИИ": "Fine-tune with AI",
  "Перейти к началу раздела": "Jump to a section",
  "Выберите раздел": "Choose a section",
  "Выберите раздел для настройки": "Choose a section to configure",
  "Открыть раздел": "Open section",
  "Что вы хотите изменить?": "What would you like to change?",
  "Подключение ИИ пока не настроено.": "AI integration is not configured yet.",
  "Ваше сообщение": "Your message",
  "Опишите, что изменить...": "Describe what you would like to change...",
  "ДОПОЛНИТЕЛЬНАЯ ПРОГРАММА": "OPTIONAL APP",
  "Настроить звук?": "Configure audio?",
  "Настроить звук Windows?": "Configure Windows sound?",
  "Откройте параметры устройств вывода и ввода, уровня громкости и микшера приложений.": "Open settings for output and input devices, volume, and the app mixer.",
  "Открыть настройки звука Windows": "Open Windows sound settings",
  "Equalizer APO — отдельная программа для настройки системного звука. Она не устанавливается автоматически.": "Equalizer APO is a separate app for configuring system audio. It is not installed automatically.",
  "Открыть загрузку Equalizer APO": "Open Equalizer APO download",
  "К результату": "View results",
  "Тема Windows": "Windows theme",
  "Попросить ИИ настроить Windows": "Ask AI to configure Windows",
  "Опишите желаемый результат. ИИ предложит только настройки Configer; перед применением вы сможете проверить план.": "Describe the result you want. AI will suggest only Configer settings, and you can review the plan before applying it.",
  "Локальная модель Ollama": "Local Ollama model",
  "Выберите модель ИИ": "Choose an AI model",
  "Выберите модель Ollama": "Choose an Ollama model",
  "Проверяем Ollama...": "Checking Ollama...",
  "Обновить список моделей": "Refresh model list",
  "Скачать модель": "Download model",
  "Скачать и установить Ollama": "Download and install Ollama",
  "Скачать выбранную модель": "Download selected model",
  "Скачивание модели...": "Downloading model...",
  "Не удалось скачать модель": "Could not download the model",
  "Подготавливаем скачивание модели...": "Preparing model download...",
  "Модель скачается автоматически после отправки запроса.": "The model will download automatically when you send a request.",
  "Отправить запрос ИИ": "Send AI request",
  "Установка Ollama...": "Installing Ollama...",
  "Установщик Ollama запущен. Завершите установку, затем нажмите «Обновить список моделей».": "The Ollama installer has started. Finish installation, then refresh the model list.",
  "Ollama не найден. Установите его, чтобы запустить локальный ИИ.": "Ollama was not found. Install it to use local AI.",
  "Модель скачана и готова к запуску": "Model downloaded and ready",
  "Лёгкая": "Lightweight",
  "Самая мощная": "Most capable",
  "Простые настройки с быстрой загрузкой": "Simple settings with a quick download",
  "Баланс возможностей и скорости": "Balance of capability and speed",
  "Лучшая из этих моделей для сложных запросов": "Best of these models for complex requests",
  "около 523 МБ": "about 523 MB",
  "около 1,4 ГБ": "about 1.4 GB",
  "около 2,5 ГБ": "about 2.5 GB",
  "Скачивание модели завершилось ошибкой": "Model download failed",
  "Скачивание установщика Ollama завершилось ошибкой": "Ollama installer download failed",
  "Ваше пожелание": "Your request",
  "Например: сделай интерфейс темнее и текст удобнее для чтения": "For example: make the interface darker and text easier to read",
  "Предложить настройки": "Suggest settings",
  "Проверьте план": "Review the plan",
  "Не применять": "Discard",
  "Применить через Configer": "Apply with Configer",
  "Готово": "Done",
  "Быстрая": "Lightweight",
  "Сбалансированная": "Balanced",
  "Лучшая": "Best",
  "Быстрые простые рекомендации": "Fast, simple suggestions",
  "Хороший баланс скорости и качества": "Good balance of speed and quality",
  "Самая подробная модель, работает медленнее": "Most capable model; slower",
  "Ollama подключён. Модели работают локально на этом компьютере.": "Ollama is connected. Models run locally on this computer.",
  "около 2 ГБ": "about 2 GB",
  "около 5 ГБ": "about 5 GB",
  "около 9 ГБ": "about 9 GB",
  "План готов. Проверьте его перед применением.": "Plan is ready. Review it before applying.",
  "В плане нет настроек для применения.": "There are no settings in this plan to apply.",
  "Настройки не применялись.": "No settings were applied.",
  "Параметры": "Settings",
  "Главная": "Home",
  "Персонализация": "Personalization",
  "Режим Windows": "Windows mode",
  "Предпросмотр темы Windows": "Windows theme preview",
  "Светлая тема Windows": "Light Windows theme",
  "Тёмная тема Windows": "Dark Windows theme",
  "Предпросмотр текста": "Text preview",
  "Настройки Windows станут удобнее для чтения.": "Windows settings will be easier to read.",
  "Предпросмотр указателя": "Pointer preview",
  "Предпросмотр ночного света": "Night light preview",
  "Теплота предпросмотра": "Preview warmth",
  "Передвиньте разделитель для сравнения": "Move the divider to compare",
  "Без HDR": "Without HDR",
  "Пример оформления рабочего стола с Rainmeter": "Example Rainmeter desktop",
  "Скин Mond: дата, часы, музыка и виджеты рабочего стола": "Mond skin: date, clock, music, and desktop widgets",
  "Выбранные настройки применены; остальные параметры не менялись. Здесь можно проверить результат или отменить изменения.": "Selected settings have been applied; all others were left unchanged. Review the result or revert changes here.",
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
  "РАЗДЕЛ НАСТРОЙКИ": "SETTINGS SECTION",
  "Экран и оформление": "Display & appearance",
  "Проводник": "File Explorer",
  "Буфер обмена": "Clipboard",
  "Курсор": "Cursor",
  "Мышь": "Mouse",
  "Панель задач": "Taskbar",
  "Меню «Пуск»": "Start menu",
  "Звук": "Sound",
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
  "План ИИ применён": "AI plan applied",
  "Скрыть сводку ИИ": "Dismiss AI summary",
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
  "(включая прежние обои)": "(including the previous wallpaper)",
  "Configer вернул неверный результат применения.": "Configer returned an invalid apply result.",
  "Configer проверяет выбранные настройки...": "Configer is checking the selected settings...",
  "Ollama вернул неверные сведения о моделях.": "Ollama returned invalid model information.",
  "Ollama вернул неверный статус скачивания модели.": "Ollama returned an invalid model download status.",
  "Ollama вернул неверный статус установки.": "Ollama returned an invalid installation status.",
  "Windows вернула неверный результат применения настроек.": "Windows returned an invalid settings result.",
  "Windows вернула неверный список папок быстрого доступа.": "Windows returned an invalid Quick Access folder list.",
  "Windows вернула неизвестное состояние Auto HDR": "Windows returned an unknown Auto HDR state",
  "Версия системы": "System version",
  "Выберите модель Ollama.": "Choose an Ollama model.",
  "ИИ анализирует ваше пожелание...": "AI is analyzing your request...",
  "ИИ вернул план неверного формата.": "AI returned a plan in an invalid format.",
  "ИИ вернул план неверного формата": "AI returned a plan in an invalid format.",
  "Не удалось определить версию Windows.": "Could not detect the Windows version.",
  "Новых изменений не было.": "There were no new changes.",
  "Обновляем интерфейс Windows...": "Refreshing the Windows interface...",
  "Опишите, какие настройки вы хотите изменить.": "Describe which settings you want to change.",
  "Откатить последние настройки Windows? Это вернёт значения из сохранённой резервной копии.": "Revert the latest Windows settings? This restores values from the saved backup.",
  "Отменить все изменения, внесённые Configer, и начать мастер заново?": "Undo all changes made by Configer and restart the wizard?",
  "План не содержит изменений. Уточните пожелание.": "The plan contains no changes. Please clarify your request.",
  "Подбираем только доступные настройки Configer...": "Selecting only available Configer settings...",
  "Применяем настройки с резервным копированием...": "Applying settings and creating a backup...",
  "Проверяем план и допустимые значения...": "Checking the plan and allowed values...",
  "Скачивание выбранной модели уже выполняется.": "The selected model is already downloading.",
  "Скачивание завершилось, но модель не появилась в списке Ollama.": "The download finished, but the model did not appear in Ollama's model list.",
  "Сначала запустите Ollama и обновите список моделей.": "Start Ollama and refresh the model list first.",
  "Установите Ollama, чтобы использовать локальный ИИ.": "Install Ollama to use local AI.",
  "Загрузка модели": "Model download",
  "Загрузка установщика Ollama": "Ollama installer download",
  "Изображение без HDR": "Image without HDR",
  "Изображение с HDR": "Image with HDR",
  "Предпросмотр акцентного цвета": "Accent color preview",
  "Пример рабочего стола с Rainmeter и виджетом часов": "Example desktop with Rainmeter and a clock widget",
  "Пример скина Mond для Rainmeter с часами, погодой и музыкальным плеером": "Example Mond Rainmeter skin with a clock, weather, and music player",
  "Подготавливаем скачивание модели...": "Preparing model download...",
  "Скачиваем официальный установщик Ollama...": "Downloading the official Ollama installer...",
  "Запускаем установщик Ollama. Завершите установку в его окне.": "Starting the Ollama installer. Complete the installation in its window.",
  "Не удалось скачать модель": "Could not download the model",
  "Не удалось начать скачивание модели": "Could not start downloading the model",
  "Не удалось начать скачивание установщика Ollama": "Could not start downloading the Ollama installer",
  "Не удалось подключиться к локальному Ollama. Запустите Ollama и повторите попытку.": "Could not connect to local Ollama. Start Ollama and try again.",
  "Ollama вернул некорректный JSON": "Ollama returned invalid JSON.",
  "Ollama вернул ответ неверного формата": "Ollama returned a response in an invalid format.",
  "Модель вернула ответ неверного формата": "The model returned a response in an invalid format.",
  "Модель не вернула корректный JSON-план": "The model did not return a valid JSON plan.",
  "Модель вернула план с неверной структурой": "The model returned a plan with an invalid structure.",
  "Не удалось скачать или запустить Ollama": "Could not download or start Ollama.",
  "Не удалось запустить Ollama": "Could not start Ollama.",
  "Размер установщика Ollama превышает допустимый предел": "The Ollama installer exceeds the allowed size limit.",
  "Сервер Ollama вернул пустой установщик": "The Ollama server returned an empty installer.",
  "Ollama вернул неверный список моделей": "Ollama returned an invalid model list.",
  "Ollama вернул неверный статус скачивания": "Ollama returned an invalid download status.",
  "Ollama завершил скачивание без подтверждения успеха": "Ollama finished downloading without confirming success.",
  "Ollama не запущен": "Ollama is not running.",
  "Ollama не запущен. Установите Ollama и проверьте подключение.": "Ollama is not running. Install Ollama and check the connection.",
  "Автоматическая установка Ollama поддерживается только в Windows": "Automatic Ollama installation is supported only on Windows.",
  "Выберите одну из трёх доступных моделей": "Choose one of the three available models.",
  "Дождитесь завершения текущего скачивания модели": "Wait for the current model download to finish.",
  "Модель уже установлена": "The model is already installed.",
  "Не удалось начать установку Ollama": "Could not start the Ollama installation.",
  "Не удалось определить папку AppData для загрузки Ollama": "Could not locate the AppData folder for the Ollama download.",
  "Не удалось удалить временный файл установщика Ollama": "Could not remove the temporary Ollama installer file.",
  "Ответ Ollama о скачивании слишком большой": "Ollama's download status response is too large.",
  "Ответ Ollama превышает допустимый размер": "Ollama's response exceeds the allowed size.",
  "Подключаемся к хранилищу моделей...": "Connecting to the model library...",
  "Скачиваем модель...": "Downloading model...",
  "Не удалось проверить Ollama: ": "Could not check Ollama: ",
  "Запрос не должен превышать ": "The request must not exceed ",
  "Модель не установлена. Установите её командой: ": "The model is not installed. Install it with: ",
  "Auto HDR не включён в список выбранных настроек": "Auto HDR is not included in the selected settings.",
  "Активных изменений для отмены нет.": "There are no active changes to revert.",
  "Быстрый доступ": "Quick access",
  "В одной теме можно выбрать только один вариант": "Only one option can be selected for a theme.",
  "В плане нет настроек для применения": "There are no settings in this plan to apply.",
  "В файле состояния указана неизвестная страница": "The state file contains an unknown page.",
  "Включена": "Enabled",
  "Включить историю буфера обмена Win+V": "Enable clipboard history (Win+V)",
  "Выберите значение Auto HDR на странице настройки дисплея": "Choose an Auto HDR value on the display settings page.",
  "Выберите папки быстрого доступа": "Choose Quick Access folders.",
  "Выберите папки быстрого доступа на странице проводника": "Choose Quick Access folders on the File Explorer page.",
  "Выберите стандартный курсор или файл .cur/.ani": "Choose the default cursor or a .cur/.ani file.",
  "Выберите существующий файл курсора .cur или .ani": "Choose an existing .cur or .ani cursor file.",
  "Выберите хотя бы одну настройку": "Choose at least one setting.",
  "Выбранный курсор не включён в настройки": "The selected cursor is not included in the settings.",
  "Выключена": "Disabled",
  "Выравнивание панели задач Windows 11": "Windows 11 taskbar alignment",
  "Для Auto HDR выберите состояние переключателя": "Choose an Auto HDR toggle state.",
  "Для курсора выберите стандартный или пользовательский файл": "Choose the default cursor or a custom file.",
  "Значения заданы для невыбранных настроек": "Values were supplied for settings that were not selected.",
  "Изменения возвращены к исходным значениям.": "Changes were restored to their original values.",
  "Изменения текущего сеанса отменены.": "Changes from the current session were reverted.",
  "Изменения уже применены.": "Changes have already been applied.",
  "ИИ вернул недопустимые значения настроек": "AI returned invalid setting values.",
  "ИИ вернул недопустимый список настроек": "AI returned an invalid list of settings.",
  "ИИ не вернул краткое описание плана": "AI did not return a brief plan summary.",
  "ИИ предложил настройку, недоступную в безопасном режиме": "AI suggested a setting that is unavailable in safe mode.",
  "ИИ предложил противоречащие друг другу настройки": "AI suggested conflicting settings.",
  "ИИ указал значения для невыбранных настроек": "AI supplied values for settings that were not selected.",
  "История буфера обмена": "Clipboard history",
  "Масштаб текста Windows": "Windows text scale",
  "Настройки Windows открыты": "Windows Settings opened.",
  "Не удалось открыть настройки Windows": "Could not open Windows Settings.",
  "Не удалось открыть ссылку во внешнем браузере": "Could not open the link in an external browser.",
  "Не удалось сохранить резервную копию; настройки возвращены": "Could not save the backup; settings were restored.",
  "Неверный формат состояния интерфейса": "Invalid interface state format.",
  "Недавние элементы меню «Пуск»": "Recent items in the Start menu",
  "Недопустимое значение параметра Auto HDR": "Invalid Auto HDR setting value.",
  "Недопустимый формат глобальных параметров DirectX": "Invalid DirectX global settings format.",
  "Окно приложения ещё не готово": "The app window is not ready yet.",
  "Откат выполнен для всех изменений текущего сеанса": "All changes from the current session were reverted.",
  "Открывать Проводник в разделе «Этот компьютер»": "Open File Explorer to This PC",
  "Папки быстрого доступа не включены в настройки": "Quick Access folders are not included in the settings.",
  "Папки быстрого доступа проводника": "File Explorer Quick Access folders",
  "Показывать недавние элементы в меню «Пуск»": "Show recent items in the Start menu",
  "Показывать скрытые файлы (не системные)": "Show hidden files (not system files)",
  "Показывать часто используемые приложения": "Show frequently used apps",
  "Пользовательские значения должны быть объектом": "Custom values must be an object.",
  "Путь к файлу курсора должен быть текстом": "The cursor file path must be text.",
  "Раздел запуска проводника": "File Explorer startup location",
  "Светлая тема Windows и приложений": "Light Windows and app theme",
  "Скрытые файлы": "Hidden files",
  "Список настроек должен быть массивом": "The settings list must be an array.",
  "Страница открыта во внешнем браузере": "The page was opened in the external browser.",
  "Тема": "Theme",
  "Тёмная тема Windows и приложений": "Dark Windows and app theme",
  "Файл состояния интерфейса повреждён": "The interface state file is corrupted.",
  "Часто используемые приложения меню «Пуск»": "Frequently used apps in the Start menu",
  "Число строк прокрутки за шаг колёсика": "Number of scroll lines per wheel step",
  "Этот компьютер": "This PC",
}));

const originalText = new WeakMap();
const originalAttributes = new WeakMap();
const translatableAttributes = ["aria-label", "title", "placeholder"];

function translatedPhrase(text) {
  if (translations.has(text)) return translations.get(text);
  const percentStatus = text.match(/^(.*?) \((\d+)%\)$/);
  if (percentStatus) {
    return `${translatedPhrase(percentStatus[1])} (${percentStatus[2]}%)`;
  }
  const promptLengthError = text.match(/^Запрос не должен превышать (\d+) символов$/);
  if (promptLengthError) {
    return `The request must not exceed ${promptLengthError[1]} characters.`;
  }
  const ollamaHttpError = text.match(/^Ollama вернул HTTP (\d+)(?::\s*(.*))?$/);
  if (ollamaHttpError) {
    const detail = ollamaHttpError[2]
      ? `: ${translatedPhrase(ollamaHttpError[2])}`
      : "";
    return `Ollama returned HTTP ${ollamaHttpError[1]}${detail}`;
  }
  const ollamaError = text.match(/^Ollama: (.+)$/);
  if (ollamaError) return `Ollama: ${translatedPhrase(ollamaError[1])}`;
  const dynamicPrefixes = [
    [/^Не удалось получить состояние папок быстрого доступа: /, "Could not read Quick Access folder state: "],
    [/^Настройки применены, но не удалось обновить оболочку Windows: /, "Settings were applied, but Windows could not refresh the shell: "],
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
    [/^Не удалось проверить Ollama: /, "Could not check Ollama: "],
    [/^Не удалось запустить Ollama: /, "Could not start Ollama: "],
    [/^Не удалось удалить временный файл установщика Ollama: /, "Could not remove the temporary Ollama installer file: "],
    [/^Не удалось применить папки быстрого доступа, а откат настроек не удался: /, "Could not apply Quick Access folders, and settings rollback also failed: "],
    [/^Обои не применены, а откат настроек не удался: /, "Wallpaper was not applied, and settings rollback also failed: "],
    [/^Не удалось сохранить резервную копию обоев; ошибки отката: /, "Could not save the wallpaper backup; rollback errors: "],
    [/^Неизвестная настройка: /, "Unknown setting: "],
    [/^Неизвестная страница интерфейса: /, "Unknown interface page: "],
    [/^Неизвестная страница: /, "Unknown page: "],
    [/^Настройки применены, но не удалось проверить резервные копии: /, "Settings were applied, but backups could not be checked: "],
    [/^Ошибка интерфейса: /, "Interface error: "],
    [/^Скачивание модели завершилось ошибкой: /, "Model download failed: "],
    [/^Не удалось скачать модель: /, "Could not download the model: "],
    [/^Не удалось получить план ИИ: /, "Could not get the AI plan: "],
    [/^Не удалось применить план: /, "Could not apply the plan: "],
    [/^Скачивание установщика Ollama завершилось ошибкой: /, "Ollama installer download failed: "],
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
  const missingModel = text.match(
    /^Модель (.+) не установлена \(загрузка (.+)\)\. Модель скачается автоматически при отправке запроса\.$/,
  );
  if (missingModel) {
    return `Model ${missingModel[1]} is not installed (download: ${translatedPhrase(missingModel[2])}). It will download automatically when you send a request.`;
  }
  const manualMissingModel = text.match(
    /^Модель (.+) не установлена\. Установите её командой: ollama pull (.+)$/,
  );
  if (manualMissingModel) {
    return `Model ${manualMissingModel[1]} is not installed. Install it with: ollama pull ${manualMissingModel[2]}`;
  }
  if (text.startsWith("Настройки применены. Резервная копия: ")) {
    return text
      .replace("Настройки применены. Резервная копия: ", "Settings applied. Backup: ")
      .replace(" (включая прежние обои)", " (including the previous wallpaper)");
  }
  return text;
}

function localizedPhrase(text) {
  return interfaceLanguage === "en" ? translatedPhrase(text) : text;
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
  if (element.closest("[data-no-translate]")) return;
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
  languageToggle.setAttribute(
    "aria-label",
    interfaceLanguage === "ru"
      ? "Переключить язык на английский"
      : "Switch language to Russian",
  );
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
  populateSectionNavigation();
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

function populateSectionNavigation() {
  const sectionStarts = new Map();
  wizardSteps.forEach((pageName) => {
    const sectionName = wizardSections[pageName];
    if (sectionName && !sectionStarts.has(sectionName)) {
      sectionStarts.set(sectionName, pageName);
    }
  });

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = "Выберите раздел";
  sectionNavigationSelect.replaceChildren(placeholder);
  sectionStarts.forEach((pageName, sectionName) => {
    const option = document.createElement("option");
    option.value = pageName;
    option.textContent = sectionName;
    sectionNavigationSelect.append(option);
  });
  translateTree(sectionNavigationSelect);
  openSectionButton.disabled = !sectionNavigationSelect.value;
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

let sectionIntroTimeout;

sectionIntro.addEventListener("cancel", (event) => {
  event.preventDefault();
});

function hideSectionIntro() {
  clearTimeout(sectionIntroTimeout);
  if (sectionIntro.open) sectionIntro.close();
  sectionIntro.setAttribute("aria-hidden", "true");
  sectionIntro.classList.remove("is-visible");
}

function showSectionIntro(title) {
  hideSectionIntro();
  sectionIntroTitle.textContent = title;
  translateTree(sectionIntro);
  sectionIntro.setAttribute("aria-hidden", "false");
  sectionIntro.showModal();
  sectionIntro.classList.remove("is-visible");
  void sectionIntro.offsetWidth;
  sectionIntro.classList.add("is-visible");
  sectionIntroTimeout = setTimeout(hideSectionIntro, 1500);
}

function updateAIModelStatus() {
  aiModelStatus.hidden = false;
  const profile = aiProfiles.find((item) => item.id === aiModelSelect.value);
  if (!profile) {
    aiModelStatus.textContent = aiOllamaAvailable
      ? "Выберите модель Ollama."
      : aiModelStatus.dataset.connectionMessage
        || "Установите Ollama, чтобы использовать локальный ИИ.";
    return;
  }
  if (!aiOllamaAvailable) {
    aiModelStatus.textContent = aiModelStatus.dataset.connectionMessage
      || "Установите Ollama, чтобы использовать локальный ИИ.";
    return;
  }
  if (!aiInstalledModels.includes(profile.model)) {
    aiModelStatus.textContent =
      `Модель ${profile.model} не установлена (загрузка ${profile.size}). Модель скачается автоматически при отправке запроса.`;
    return;
  }
  aiModelStatus.textContent = "";
  aiModelStatus.hidden = true;
}

function resizeAIMessageInput() {
  aiMessageInput.style.height = "auto";
  const maximumHeight = Number.parseFloat(getComputedStyle(aiMessageInput).maxHeight);
  const height = Number.isFinite(maximumHeight)
    ? Math.min(aiMessageInput.scrollHeight, maximumHeight)
    : aiMessageInput.scrollHeight;
  aiMessageInput.style.height = `${height}px`;
  aiMessageInput.style.overflowY =
    aiMessageInput.scrollHeight > height ? "auto" : "hidden";
}

function updateAIControls() {
  const profile = aiProfiles.find((item) => item.id === aiModelSelect.value);
  const canRequest = aiOllamaAvailable && profile;
  aiModelSelect.disabled =
    !ready || aiBusy || aiDownloading || aiInstalling || aiProfiles.length === 0;
  aiMessageInput.disabled = aiBusy;
  aiGenerateButton.disabled =
    !ready || aiBusy || !canRequest || !aiMessageInput.value.trim();
  aiApplyButton.disabled =
    !ready || aiBusy || !aiRecommendation || !aiRecommendation.tweak_ids.length;
  aiDiscardButton.disabled = aiBusy;
  document.querySelector(".chat-back").disabled = aiBusy;
  updateAIDownloadControls();
}

function updateAIProfileOptions(selectedModel = aiModelSelect.value) {
  aiModelSelect.replaceChildren();
  aiProfiles.forEach((profile) => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.dataset.noTranslate = "true";
    const modelDetails = profile.model.match(/^([a-z]+)(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)b$/i);
    const modelName = modelDetails
      ? `${modelDetails[1].charAt(0).toUpperCase()}${modelDetails[1].slice(1)} `
        + `${modelDetails[2]} ${modelDetails[3]}B `
        + `(${modelDetails[3]} ${interfaceLanguage === "en" ? "billion parameters" : "млрд параметров"})`
      : profile.model;
    option.textContent =
      `${localizedPhrase(profile.label)} · ${modelName} — ${localizedPhrase(profile.description)}`;
    aiModelSelect.append(option);
  });
  if (aiProfiles.some((profile) => profile.id === selectedModel)) {
    aiModelSelect.value = selectedModel;
  } else if (aiProfiles.some((profile) => profile.id === "balanced")) {
    aiModelSelect.value = "balanced";
  }
}

async function loadAIOptions(force = false) {
  if (!ready || (aiOptionsLoaded && !force)) return;
  aiOptionsLoaded = true;
  aiModelStatus.textContent = "Проверяем Ollama...";
  try {
    const options = await window.pywebview.api.get_ai_options();
    if (
      !Array.isArray(options?.profiles)
      || !Array.isArray(options?.installed_models)
      || typeof options.available !== "boolean"
      || typeof options.ollama_installed !== "boolean"
    ) {
      throw new Error("Ollama вернул неверные сведения о моделях.");
    }
    const selectedModel = aiModelSelect.value;
    aiProfiles = options.profiles.filter((profile) =>
      typeof profile?.id === "string"
      && typeof profile?.model === "string"
      && typeof profile?.label === "string"
      && typeof profile?.size === "string"
      && typeof profile?.description === "string");
    aiInstalledModels = options.installed_models.filter(
      (model) => typeof model === "string",
    );
    aiOllamaAvailable = options.available;
    aiOllamaInstalled = options.ollama_installed;
    aiOptionsResolved = true;
    aiModelStatus.dataset.connectionMessage = options.message || "";
    updateAIProfileOptions(selectedModel);
    updateAIModelStatus();
  } catch (error) {
    aiOllamaAvailable = false;
    aiOptionsResolved = true;
    aiModelStatus.dataset.connectionMessage =
      `Не удалось проверить Ollama: ${error.message || error}`;
    aiModelStatus.textContent = aiModelStatus.dataset.connectionMessage;
  } finally {
    updateAIControls();
  }
}

function updateAIDownloadControls() {
  const profile = aiProfiles.find((item) => item.id === aiModelSelect.value);
  const modelInstalled = profile && aiInstalledModels.includes(profile.model);
  aiInstallOllamaButton.hidden =
    !aiOptionsResolved || aiOllamaInstalled || aiOllamaAvailable;
  aiInstallOllamaButton.disabled = !ready || aiBusy || aiDownloading || aiInstalling;
  aiDownloadModelButton.hidden = !aiOllamaAvailable || !profile || modelInstalled;
  aiDownloadModelButton.textContent = profile
    ? `${localizedPhrase("Скачать модель")} ${profile.model} (${localizedPhrase(profile.size)})`
    : localizedPhrase("Скачать выбранную модель");
  aiDownloadModelButton.disabled =
    !ready || aiBusy || aiDownloading || aiInstalling || !aiOllamaAvailable;
  aiRefreshModelsButton.disabled = !ready || aiBusy || aiDownloading || aiInstalling;
}

async function downloadAIModel(profile) {
  if (!profile || aiDownloading) {
    throw new Error("Скачивание выбранной модели уже выполняется.");
  }
  aiDownloading = true;
  aiModelDownloadProgress.hidden = false;
  aiModelDownloadProgress.removeAttribute("value");
  aiModelStatus.textContent = "Подготавливаем скачивание модели...";
  updateAIControls();
  try {
    await window.pywebview.api.download_ai_model(profile.id);
    let download;
    do {
      download = await window.pywebview.api.get_ai_model_download_status();
      if (
        !download
        || typeof download.phase !== "string"
        || download.model !== profile.model
        || !["starting", "downloading", "completed", "error"].includes(download.phase)
      ) {
        throw new Error("Ollama вернул неверный статус скачивания модели.");
      }
      if (typeof download.percent === "number") {
        aiModelDownloadProgress.value = download.percent;
      } else {
        aiModelDownloadProgress.removeAttribute("value");
      }
      if (download.phase === "error") throw new Error(download.error || download.status);
      aiModelStatus.textContent = download.phase === "completed"
        ? "Модель скачана и готова к запуску"
        : download.percent === null
          ? "Скачивание модели..."
          : `Скачивание модели... (${download.percent}%)`;
      if (download.phase !== "completed") {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    } while (download.phase !== "completed");
    await loadAIOptions(true);
    if (!aiInstalledModels.includes(profile.model)) {
      throw new Error("Скачивание завершилось, но модель не появилась в списке Ollama.");
    }
    aiModelStatus.hidden = false;
    aiModelStatus.textContent = "Модель скачана и готова к запуску";
  } catch (error) {
    aiModelStatus.textContent =
      `Скачивание модели завершилось ошибкой: ${error.message || error}`;
    throw error;
  } finally {
    aiDownloading = false;
    aiModelDownloadProgress.hidden = true;
    updateAIControls();
  }
}

async function downloadSelectedAIModel() {
  const profile = aiProfiles.find((item) => item.id === aiModelSelect.value);
  if (!profile || aiDownloading || aiBusy) return;
  try {
    await downloadAIModel(profile);
  } catch (error) {
    aiStatus.textContent =
      `Не удалось скачать модель: ${error.message || error}`;
  }
}

async function installOllama() {
  if (aiInstalling || aiBusy) return;
  aiInstalling = true;
  aiInstallProgress.hidden = false;
  aiInstallProgress.removeAttribute("value");
  aiModelStatus.textContent = "Установка Ollama...";
  updateAIControls();
  try {
    await window.pywebview.api.install_ollama();
    let installation;
    do {
      installation = await window.pywebview.api.get_ollama_install_status();
      if (!installation || typeof installation.phase !== "string") {
        throw new Error("Ollama вернул неверный статус установки.");
      }
      if (typeof installation.percent === "number") {
        aiInstallProgress.value = installation.percent;
      } else {
        aiInstallProgress.removeAttribute("value");
      }
      if (installation.phase === "error") {
        throw new Error(installation.error || installation.status);
      }
      if (installation.phase === "installer_started") break;
      aiModelStatus.textContent = installation.percent === null
        ? installation.status
        : `${installation.status} (${installation.percent}%)`;
      await new Promise((resolve) => setTimeout(resolve, 900));
    } while (true);
    aiModelStatus.textContent =
      "Установщик Ollama запущен. Завершите установку, затем нажмите «Обновить список моделей».";
    aiOllamaInstalled = true;
  } catch (error) {
    aiModelStatus.textContent =
      `Скачивание установщика Ollama завершилось ошибкой: ${error.message || error}`;
  } finally {
    aiInstalling = false;
    aiInstallProgress.hidden = true;
    updateAIControls();
  }
}

function beginAIProgress(mode) {
  const messages = mode === "apply"
    ? [
      "Configer проверяет выбранные настройки...",
      "Применяем настройки с резервным копированием...",
      "Обновляем интерфейс Windows...",
    ]
    : [
      "ИИ анализирует ваше пожелание...",
      "Подбираем только доступные настройки Configer...",
      "Проверяем план и допустимые значения...",
    ];
  let messageIndex = 0;
  aiProgressText.textContent = messages[messageIndex];
  aiProgress.hidden = false;
  document.querySelector('[data-page="chat"]').classList.add("ai-busy");
  clearInterval(aiProgressTimer);
  aiProgressTimer = setInterval(() => {
    messageIndex = (messageIndex + 1) % messages.length;
    aiProgressText.textContent = messages[messageIndex];
  }, 1800);
}

function endAIProgress() {
  clearInterval(aiProgressTimer);
  aiProgressTimer = null;
  aiProgress.hidden = true;
  document.querySelector('[data-page="chat"]').classList.remove("ai-busy");
}

function resetAIChat() {
  endAIProgress();
  aiMessageInput.value = "";
  resizeAIMessageInput();
  aiStatus.textContent = "";
  aiProgressText.textContent = "";
  aiRecommendation = null;
  aiRecommendationSummary.textContent = "";
  aiChangeList.replaceChildren();
  aiRecommendationPanel.hidden = true;
  aiResultSummary.textContent = "";
  aiResultBackup.textContent = "";
  aiResult.hidden = true;
  updateAIModelStatus();
  updateAIControls();
}

function renderAIRecommendation(recommendation) {
  aiRecommendationSummary.textContent = recommendation.summary;
  aiChangeList.replaceChildren();
  recommendation.changes.forEach((change) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const value = document.createElement("span");
    label.textContent = change.label;
    value.textContent = change.value;
    item.append(label, value);
    aiChangeList.append(item);
  });
  if (!recommendation.changes.length) {
    const item = document.createElement("li");
    item.textContent = "План не содержит изменений. Уточните пожелание.";
    aiChangeList.append(item);
  }
  aiRecommendationPanel.hidden = false;
  translateTree(aiRecommendationPanel);
}

function renderAISummaryResult(result) {
  aiSummaryResultSummary.textContent = result.summary;
  aiSummaryResultBackup.textContent = result.plan_ids.length
    ? `Резервная копия: ${result.plan_ids.join(", ")}`
    : "Новых изменений не было.";
  aiSummaryChangeList.replaceChildren();
  result.changes.forEach((change) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const value = document.createElement("span");
    label.textContent = change.label;
    value.textContent = change.value;
    item.append(label, value);
    aiSummaryChangeList.append(item);
  });
  aiSummaryResult.hidden = false;
  translateTree(aiSummaryResult);
}

async function generateAIRecommendation() {
  if (!ready || aiBusy) return;
  const userRequest = aiMessageInput.value.trim();
  if (!userRequest) {
    aiStatus.textContent = "Опишите, какие настройки вы хотите изменить.";
    return;
  }
  if (!aiOllamaAvailable) {
    aiStatus.textContent = "Сначала запустите Ollama и обновите список моделей.";
    return;
  }
  const profile = aiProfiles.find((item) => item.id === aiModelSelect.value);
  if (!profile) {
    updateAIModelStatus();
    return;
  }

  aiBusy = true;
  aiRecommendation = null;
  aiRecommendationPanel.hidden = true;
  aiResult.hidden = true;
  aiStatus.textContent = "";
  updateAIControls();
  try {
    if (!aiInstalledModels.includes(profile.model)) {
      await downloadAIModel(profile);
    }
    beginAIProgress("plan");
    const result = await window.pywebview.api.recommend_ai_settings(
      userRequest,
      profile.id,
      interfaceLanguage,
    );
    if (
      !Array.isArray(result?.tweak_ids)
      || !result.tweak_ids.every((id) => typeof id === "string")
      || typeof result.custom_values !== "object"
      || result.custom_values === null
      || Array.isArray(result.custom_values)
      || typeof result.summary !== "string"
      || !Array.isArray(result.changes)
      || !result.changes.every((change) =>
        typeof change?.label === "string" && typeof change?.value === "string")
    ) {
      throw new Error("ИИ вернул план неверного формата.");
    }
    aiRecommendation = {
      tweak_ids: result.tweak_ids,
      custom_values: result.custom_values,
      summary: result.summary,
      changes: result.changes,
    };
    renderAIRecommendation(aiRecommendation);
    aiStatus.textContent = "План готов. Проверьте его перед применением.";
  } catch (error) {
    aiStatus.textContent = `Не удалось получить план ИИ: ${error.message || error}`;
  } finally {
    aiBusy = false;
    endAIProgress();
    updateAIControls();
  }
}

async function applyAIRecommendation() {
  if (!ready || aiBusy || !aiRecommendation?.tweak_ids.length) return;
  aiBusy = true;
  aiStatus.textContent = "";
  beginAIProgress("apply");
  updateAIControls();
  try {
    const result = await window.pywebview.api.apply_ai_recommendation({
      tweak_ids: aiRecommendation.tweak_ids,
      custom_values: aiRecommendation.custom_values,
      summary: aiRecommendation.summary,
    }, interfaceLanguage);
    if (
      typeof result?.summary !== "string"
      || !Array.isArray(result.plan_ids)
      || !result.plan_ids.every((planId) => typeof planId === "string")
      || !Array.isArray(result.changes)
      || !result.changes.every((change) =>
        typeof change?.label === "string" && typeof change?.value === "string")
    ) {
      throw new Error("Configer вернул неверный результат применения.");
    }
    currentLivePlanIds = [...result.plan_ids];
    aiResultSummary.textContent = result.summary;
    aiResultBackup.textContent = result.plan_ids.length
      ? `Резервная копия: ${result.plan_ids.join(", ")}`
      : "Новых изменений не было.";
    aiResult.hidden = false;
    renderAISummaryResult(result);
    aiRecommendation = null;
    showPage("summary");
    try {
      await updateRollbackButton();
    } catch (error) {
      status.textContent =
        `Не удалось проверить резервные копии: ${error.message || error}`;
    }
  } catch (error) {
    aiStatus.textContent = `Не удалось применить план: ${error.message || error}`;
  } finally {
    aiBusy = false;
    endAIProgress();
    updateAIControls();
  }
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
  const previousSection = previousPage
    ? wizardSections[previousPage.dataset.page]
    : null;
  if (previousPage?.dataset.page === "chat" && name !== "chat") {
    resetAIChat();
  }
  if (name === "chat" && previousPage) {
    document.querySelector(".chat-back").dataset.back =
      previousPage.dataset.page;
  }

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
  wizardUtilityActions.hidden = !isWizardStep;
  if (isWizardStep) {
    targetPage.append(wizardUtilityActions);
    wizardUtilityActions.open = false;
    stepCounter.textContent = `${step + 1}/${wizardSteps.length}`;
    progressFill.style.width = `${((step + 1) / wizardSteps.length) * 100}%`;
    progressBar.setAttribute("aria-valuenow", step + 1);
  }
  status.textContent = "";
  if (name === "summary") renderSummary();
  if (name === "chat") loadAIOptions();
  if (name === "wallpaper") updateWallpaperName();
  hideSectionIntro();
  const nextSection = wizardSections[name];
  if (
    persist
    && nextSection
    && nextSection !== previousSection
  ) {
    showSectionIntro(nextSection);
  }
  if (persist && previousPage && previousPage !== targetPage) playPageTransitionSound();
  if (persist && ready) savePage(name);
}

function selectedSettings() {
  const theme = touchedTweaks.has("theme")
    ? themeInputs.find((input) => input.checked)?.value
    : null;
  const settings = theme ? [theme] : [];
  const values = {};
  if (
    touchedTweaks.has("auto_hdr")
    &&
    autoHdrInitial !== null
    && autoHdrInput.checked !== autoHdrInitial
  ) {
    settings.push("auto_hdr");
    values.auto_hdr = autoHdrInput.checked;
  }
  if (
    touchedTweaks.has("show_extensions")
    && document.getElementById("show-extensions").checked
  ) {
    settings.push("show_extensions");
  }
  systemSettings.forEach(([inputId, , tweakId]) => {
    if (
      touchedTweaks.has(tweakId)
      && document.getElementById(inputId).checked
    ) {
      settings.push(tweakId);
    }
  });
  if (
    touchedTweaks.has("explorer_quick_access")
    && explorerQuickAccessInput.checked
  ) {
    settings.push("explorer_quick_access");
    values.explorer_quick_access = explorerFolderInputs
      .filter((input) => input.checked)
      .map((input) => input.dataset.quickAccessFolder);
  }
  customizableSettings.forEach((setting) => {
    if (
      !touchedTweaks.has(setting.id)
      || !document.getElementById(setting.enabledId).checked
    ) {
      return;
    }
    settings.push(setting.id);
    const value = document.getElementById(setting.valueId).value;
    if (setting.type === "color") {
      values[setting.id] = Number.parseInt(`FF${value.slice(1)}`, 16);
    } else {
      values[setting.id] = setting.valueAsString ? value : Number(value);
    }
  });
  const cursorMode = document.getElementById("cursor-mode").value;
  if (
    touchedTweaks.has("custom_cursor")
    && cursorMode === "standard"
  ) {
    settings.push("custom_cursor");
    values.custom_cursor = "__windows_default__";
  } else if (
    touchedTweaks.has("custom_cursor")
    && cursorMode === "custom"
    && selectedCursor
  ) {
    settings.push("custom_cursor");
    values.custom_cursor = selectedCursor;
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
  document.getElementById("summary-title").textContent = "Настройка завершена!";
  document.getElementById("summary-description").textContent =
    "Выбранные настройки применены; остальные параметры не менялись. Здесь можно проверить результат или отменить изменения.";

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
      markSettingsChanged(["theme"]);
      updateVisualPreviews();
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
    markSettingsChanged(["show_extensions"]);
    renderSummary();
  });
  settingRow(
    "Расширения файлов",
    extensionsToggle,
    extensionsToggle.checked ? "Показывать" : "Оставить без изменений",
  );

  systemSettings.forEach(([inputId, label, tweakId]) => {
    const source = document.getElementById(inputId);
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = source.checked;
    toggle.disabled = applying;
    toggle.setAttribute("aria-label", label);
    toggle.addEventListener("change", () => {
      source.checked = toggle.checked;
      markSettingsChanged([tweakId]);
      renderSummary();
    });
    settingRow(label, toggle, toggle.checked ? "Включить" : "Не менять");
  });

  const explorerQuickAccessToggle = document.createElement("input");
  explorerQuickAccessToggle.type = "checkbox";
  explorerQuickAccessToggle.checked = explorerQuickAccessInput.checked;
  explorerQuickAccessToggle.disabled = applying || !explorerQuickAccessAvailable;
  explorerQuickAccessToggle.setAttribute(
    "aria-label",
    "Изменить папки быстрого доступа",
  );
  explorerQuickAccessToggle.addEventListener("change", () => {
    explorerQuickAccessInput.checked = explorerQuickAccessToggle.checked;
    explorerFolderInputs.forEach((input) => {
      input.disabled = applying || !explorerQuickAccessToggle.checked;
    });
    markSettingsChanged(["explorer_quick_access"]);
    renderSummary();
  });
  const selectedExplorerFolders = explorerFolderInputs
    .filter((input) => input.checked)
    .map((input) => input.closest("label").querySelector("strong").textContent);
  settingRow(
    "Папки быстрого доступа",
    explorerQuickAccessToggle,
    explorerQuickAccessToggle.checked
      ? selectedExplorerFolders.join(", ") || "Не закреплять ни одну из этих папок"
      : "Не менять",
  );

  const autoHdrToggle = document.createElement("input");
  autoHdrToggle.type = "checkbox";
  autoHdrToggle.checked = autoHdrInput.checked;
  autoHdrToggle.disabled = applying || autoHdrInitial === null;
  autoHdrToggle.setAttribute("aria-label", "Включить Auto HDR");
  autoHdrToggle.addEventListener("change", () => {
    autoHdrInput.checked = autoHdrToggle.checked;
    markSettingsChanged(["auto_hdr"]);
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
        markSettingsChanged([setting.id]);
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
        markSettingsChanged([setting.id]);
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
        markSettingsChanged([setting.id]);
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
      markSettingsChanged([setting.id]);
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
    markSettingsChanged(["custom_cursor"]);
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
      markSettingsChanged(["wallpaper"]);
      renderSummary();
    });
    wallpaperActions.append(clearButton);
  }
  settingRow(
    "Обои рабочего стола",
    wallpaperActions,
    selectedWallpaper ? fileName(selectedWallpaper) : "Оставить без изменений",
  );

  translateTree(settingsList);
}

function scheduleLiveSettingsApply() {
  if (!ready) return;
  clearTimeout(liveUpdateTimer);
  liveUpdateTimer = setTimeout(() => {
    liveUpdateTimer = null;
    enqueueLiveSettingsApply();
  }, 180);
}

function enqueueLiveSettingsApply() {
  liveUpdateQueue = liveUpdateQueue
    .then(() => applyLiveSettings())
    .catch((error) => {
      status.textContent =
        `Не удалось применить изменения: ${error.message || error}`;
      return false;
    });
  return liveUpdateQueue;
}

async function flushLiveSettingsApply() {
  if (!ready) return true;
  clearTimeout(liveUpdateTimer);
  liveUpdateTimer = null;
  return enqueueLiveSettingsApply();
}

async function applyLiveSettings() {
  if (!ready || applying) return false;
  const selection = selectedSettings();
  const customCursorMissing =
    touchedTweaks.has("custom_cursor")
    && document.getElementById("cursor-mode").value === "custom"
    && !selectedCursor;
  status.textContent = "Применение настроек...";
  try {
    const result = await window.pywebview.api.apply_live_settings(
      selection.ids,
      selectedWallpaper,
      Object.keys(selection.values).length ? selection.values : null,
    );
    if (
      !result
      || typeof result.message !== "string"
      || !Array.isArray(result.plan_ids)
      || result.plan_ids.some((planId) => typeof planId !== "string")
    ) {
      throw new Error("Windows вернула неверный результат применения настроек.");
    }
    currentLivePlanIds = [...result.plan_ids];
    status.textContent = customCursorMissing
      ? `${result.message} Выберите файл курсора .cur или .ani.`
      : result.message;
    try {
      await updateRollbackButton();
    } catch (error) {
      status.textContent +=
        ` Не удалось проверить резервные копии: ${error.message || error}`;
    }
    return true;
  } catch (error) {
    status.textContent =
      `Не удалось применить изменения: ${error.message || error}`;
    try {
      currentLivePlanIds = await window.pywebview.api.get_live_plan_ids();
      await updateRollbackButton();
    } catch (rollbackError) {
      status.textContent +=
        ` Не удалось проверить резервные копии: ${rollbackError.message || rollbackError}`;
    }
    return false;
  }
}

function markSettingsChanged(tweakIds = []) {
  tweakIds.forEach((tweakId) => touchedTweaks.add(tweakId));
  status.textContent = "";
  if (tweakIds.length) scheduleLiveSettingsApply();
}

function resetWizardSelections() {
  themeInputs.forEach((input) => {
    input.checked = false;
  });
  document.getElementById("show-extensions").checked = false;
  systemSettings.forEach(([inputId]) => {
    document.getElementById(inputId).checked = false;
  });
  customizableSettings.forEach((setting) => {
    document.getElementById(setting.enabledId).checked = false;
    document.getElementById(setting.valueId).value = setting.defaultValue;
    document.getElementById(setting.valueId).disabled = true;
  });
  document.getElementById("cursor-mode").value = "unchanged";
  explorerQuickAccessInput.checked = false;
  explorerFolderInputs.forEach((input) => {
    input.checked = initialExplorerFolderIds.includes(
      input.dataset.quickAccessFolder,
    );
    input.disabled = true;
  });
  if (autoHdrInitial !== null) autoHdrInput.checked = autoHdrInitial;
  selectedWallpaper = null;
  selectedCursor = null;
  touchedTweaks.clear();
  currentLivePlanIds = [];
  nightLightIntensity.value = "40";
  hdrComparisonPosition.value = "50";
  document.getElementById("accent-color-enabled").checked = false;
  document.getElementById("accent-color").value = "#0078d7";
  updateWallpaperName();
  updateCursorName();
  updateRangeLabels();
  updateAccentColor();
  renderSummary();
}

async function startOver() {
  if (applying || !ready) return;
  const confirmation = interfaceLanguage === "ru"
    ? "Отменить все изменения, внесённые Configer, и начать мастер заново?"
    : "Revert all changes made by Configer and start the wizard over?";
  if (!window.confirm(confirmation)) return;
  clearTimeout(liveUpdateTimer);
  liveUpdateTimer = null;
  await liveUpdateQueue;
  applying = true;
  try {
    await window.pywebview.api.reset_live_settings();
  } catch (error) {
    status.textContent =
      `Не удалось отменить текущие изменения: ${error.message || error}`;
    return;
  } finally {
    applying = false;
  }
  resetWizardSelections();
  try {
    await updateRollbackButton();
  } catch (error) {
    status.textContent =
      `Не удалось проверить резервные копии: ${error.message || error}`;
  }
  showPage("welcome");
}

async function finishWizard() {
  if (!await flushLiveSettingsApply()) return;
  showPage("summary");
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
  updateVisualPreviews();
}

function updateVisualPreviews() {
  const selectedTheme = themeInputs.find((input) => input.checked)?.value;
  const previewTheme = selectedTheme === "dark_theme"
    ? "dark"
    : selectedTheme === "light_theme" ? "light" : windowsDefaultTheme;
  themePreview.dataset.theme = previewTheme;
  themePreviewLabel.textContent = previewTheme === "dark"
    ? "Тёмная тема Windows"
    : "Светлая тема Windows";

  const textScale = Number(document.getElementById("text-scale").value);
  textScalePreviewText.style.fontSize = `${14 * textScale / 100}px`;

  const cursorSize = Number(document.getElementById("cursor-size").value);
  const cursorWidth = 24 + ((cursorSize - 1) / 14) * 48;
  cursorPreview.style.width = `${cursorWidth}px`;
  cursorPreview.style.height = `${cursorWidth * 1.25}px`;

  const nightLightValue = Number(nightLightIntensity.value);
  nightLightPreview.style.setProperty(
    "--night-warmth",
    `${nightLightValue / 100}`,
  );
  document.getElementById("night-light-intensity-value").textContent =
    `${nightLightValue}%`;

  const hdrPosition = Number(hdrComparisonPosition.value);
  hdrComparison.style.setProperty("--hdr-split", `${hdrPosition}%`);
  document.getElementById("hdr-comparison-position-value").textContent =
    `${hdrPosition}%`;

  const mouseSpeed = Number(document.getElementById("mouse-speed").value);
  mouseSpeedPreview.style.setProperty(
    "--mouse-speed-duration",
    `${1900 - (mouseSpeed - 1) * 80}ms`,
  );
  taskbarPreviewIcons.dataset.alignment =
    document.getElementById("taskbar-alignment").value === "0"
      ? "left"
      : "center";
  const brightness = Number(brightnessPreviewLevel.value);
  brightnessPreview.style.setProperty(
    "--brightness-level",
    `${brightness / 100}`,
  );
  document.getElementById("brightness-preview-value").textContent =
    `${brightness}%`;
}

function updateAccentColor() {
  document.querySelector(".window").style.setProperty(
    "--accent-color",
    document.getElementById("accent-color").value,
  );
}

updateVisualPreviews();

async function chooseWallpaper() {
  if (!ready || applying) return;
  try {
    const path = await window.pywebview.api.choose_wallpaper(interfaceLanguage);
    if (path) {
      selectedWallpaper = path;
      markSettingsChanged(["wallpaper"]);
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
    const path = await window.pywebview.api.choose_cursor(interfaceLanguage);
    if (path) {
      selectedCursor = path;
      markSettingsChanged(["custom_cursor"]);
      updateCursorName();
      renderSummary();
      status.textContent = `Выбран курсор: ${fileName(path)}`;
    }
  } catch (error) {
    status.textContent = `Не удалось выбрать курсор: ${error.message || error}`;
  }
}

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!await flushLiveSettingsApply()) return;
    showPage(button.dataset.next, true, 1);
  });
});

document.addEventListener("pointerdown", () => {
  document.documentElement.dataset.inputMode = "pointer";
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    document.documentElement.dataset.inputMode = "keyboard";
  }
});

aiMessageInput.addEventListener("input", () => {
  resizeAIMessageInput();
  updateAIControls();
});
aiInstallOllamaButton.addEventListener("click", installOllama);
aiDownloadModelButton.addEventListener("click", downloadSelectedAIModel);
aiModelSelect.addEventListener("change", () => {
  updateAIModelStatus();
  updateAIControls();
});
aiRefreshModelsButton.addEventListener("click", () => loadAIOptions(true));
aiGenerateButton.addEventListener("click", generateAIRecommendation);
aiApplyButton.addEventListener("click", applyAIRecommendation);
aiSummaryDismissButton.addEventListener("click", () => {
  aiSummaryResult.hidden = true;
});
aiDiscardButton.addEventListener("click", () => {
  aiRecommendation = null;
  aiRecommendationPanel.hidden = true;
  aiStatus.textContent = "";
  updateAIControls();
});

sectionNavigationSelect.addEventListener("change", () => {
  openSectionButton.disabled = !sectionNavigationSelect.value;
});

openSectionButton.addEventListener("click", async () => {
  const pageName = sectionNavigationSelect.value;
  if (!pageName || !await flushLiveSettingsApply()) return;
  showPage(pageName);
});

document.getElementById("finish-wizard-button").addEventListener(
  "click",
  finishWizard,
);
document.getElementById("wizard-start-over-button").addEventListener(
  "click",
  startOver,
);
document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.back, true, -1));
});

document.querySelectorAll("[data-skip]").forEach((button) => {
  button.addEventListener("click", async () => {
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
        tweakIds.push("theme");
        break;
      case "extensions":
        document.getElementById("show-extensions").checked = false;
        tweakIds.push("show_extensions");
        break;
      case "hidden-files":
        document.getElementById("show-hidden-files").checked = false;
        tweakIds.push("show_hidden_files");
        break;
      case "clipboard":
        document.getElementById("clipboard-history").checked = false;
        tweakIds.push("clipboard_history");
        break;
      case "this-pc":
        document.getElementById("explorer-this-pc").checked = false;
        tweakIds.push("explorer_this_pc");
        break;
      case "explorer-quick-access":
        explorerQuickAccessInput.checked = false;
        tweakIds.push("explorer_quick_access");
        explorerFolderInputs.forEach((input) => {
          input.checked = initialExplorerFolderIds.includes(
            input.dataset.quickAccessFolder,
          );
          input.disabled = true;
        });
        break;
      case "cursor":
        document.getElementById("cursor-mode").value = "unchanged";
        selectedCursor = null;
        tweakIds.push("custom_cursor");
        updateCursorName();
        break;
      case "auto-hdr":
        if (autoHdrInitial !== null) autoHdrInput.checked = autoHdrInitial;
        tweakIds.push("auto_hdr");
        break;
      case "wallpaper":
        selectedWallpaper = null;
        tweakIds.push("wallpaper");
        updateWallpaperName();
        break;
    }

    markSettingsChanged(tweakIds);
    updateVisualPreviews();
    updateRangeLabels();
    if (!await flushLiveSettingsApply()) return;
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
  markSettingsChanged(["custom_cursor"]);
  renderSummary();
});
document.getElementById("start-over-button").addEventListener("click", startOver);

rollbackButton.addEventListener("click", async () => {
  if (!ready || applying) return;
  clearTimeout(liveUpdateTimer);
  liveUpdateTimer = null;
  await liveUpdateQueue;
  let latestPlanId;
  try {
    latestPlanId = await window.pywebview.api.get_latest_rollback_plan();
    if (latestPlanId !== null && typeof latestPlanId !== "string") {
      throw new Error("Windows вернула неверный идентификатор резервной копии.");
    }
  } catch (error) {
    status.textContent =
      `Не удалось проверить резервные копии: ${error.message || error}`;
    return;
  }
  const message = interfaceLanguage === "ru"
    ? "Откатить последние настройки Windows? Это вернёт значения из сохранённой резервной копии."
    : "Revert the latest Windows settings? This restores values from the saved backup.";
  if (!window.confirm(message)) return;

  rollbackButton.disabled = true;
  applying = true;
  renderSummary();
  try {
    status.textContent = interfaceLanguage === "ru"
      ? "Выполняется откат настроек..."
      : "Reverting settings...";
    status.textContent = await window.pywebview.api.revert_latest_settings();
    if (currentLivePlanIds.includes(latestPlanId)) {
      resetWizardSelections();
    }
  } catch (error) {
    status.textContent = `Не удалось выполнить откат: ${error.message || error}`;
  } finally {
    applying = false;
    renderSummary();
    try {
      await updateRollbackButton();
    } catch (error) {
      rollbackButton.hidden = true;
      status.textContent = `Не удалось проверить резервные копии: ${error.message || error}`;
    }
  }
});

document.getElementById("appearance-toggle").addEventListener("click", () => {
  windowElement.dataset.theme = windowElement.dataset.theme === "light" ? "dark" : "light";
});

languageToggle.addEventListener("click", () => {
  interfaceLanguage = interfaceLanguage === "ru" ? "en" : "ru";
  applyInterfaceLanguage();
  updateAIProfileOptions();
  updateAIControls();
  renderWindowsVersionInfo();
  renderSummary();
});

autoHdrInput.addEventListener("change", () => {
  markSettingsChanged(["auto_hdr"]);
  renderSummary();
});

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
  markSettingsChanged(["theme"]);
  updateVisualPreviews();
  renderSummary();
}));
document.getElementById("show-extensions").addEventListener("change", () => {
  markSettingsChanged(["show_extensions"]);
  renderSummary();
});
systemSettings.forEach(([inputId, , tweakId]) => {
  document.getElementById(inputId).addEventListener("change", () => {
    markSettingsChanged([tweakId]);
    renderSummary();
  });
});
explorerQuickAccessInput.addEventListener("change", () => {
  explorerFolderInputs.forEach((input) => {
    input.disabled = applying || !explorerQuickAccessInput.checked;
  });
  markSettingsChanged(["explorer_quick_access"]);
  renderSummary();
});
explorerFolderInputs.forEach((input) => {
  input.addEventListener("change", () => {
    markSettingsChanged(["explorer_quick_access"]);
    renderSummary();
  });
});
customizableSettings.forEach((setting) => {
  const enabled = document.getElementById(setting.enabledId);
  const value = document.getElementById(setting.valueId);
  enabled.addEventListener("change", () => {
    value.disabled = !enabled.checked;
    if (setting.type === "color") updateAccentColor();
    markSettingsChanged([setting.id]);
  });
  value.addEventListener("input", () => {
    updateRangeLabels();
    if (setting.type === "color") updateAccentColor();
    markSettingsChanged([setting.id]);
  });
  value.addEventListener("change", () => {
    updateVisualPreviews();
    markSettingsChanged([setting.id]);
  });
});
nightLightIntensity.addEventListener("input", updateVisualPreviews);
hdrComparisonPosition.addEventListener("input", updateVisualPreviews);
brightnessPreviewLevel.addEventListener("input", updateVisualPreviews);

window.addEventListener("pywebviewready", async () => {
  ready = true;
  resizeAIMessageInput();
  updateAIControls();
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
    const pinnedFolders =
      await window.pywebview.api.get_explorer_quick_access_folders();
    const folderIds = explorerFolderInputs.map(
      (input) => input.dataset.quickAccessFolder,
    );
    if (
      !Array.isArray(pinnedFolders)
      || pinnedFolders.some((folderId) => !folderIds.includes(folderId))
      || new Set(pinnedFolders).size !== pinnedFolders.length
    ) {
      throw new Error("Windows вернула неверный список папок быстрого доступа.");
    }
    explorerFolderInputs.forEach((input) => {
      input.checked = pinnedFolders.includes(input.dataset.quickAccessFolder);
    });
    initialExplorerFolderIds = [...pinnedFolders];
    explorerQuickAccessAvailable = true;
    explorerQuickAccessInput.disabled = false;
  } catch (error) {
    explorerQuickAccessInput.disabled = true;
    explorerFolderInputs.forEach((input) => {
      input.disabled = true;
    });
    startupErrors.push(
      `Не удалось получить состояние папок быстрого доступа: ${error.message || error}`,
    );
  }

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
    windowsDefaultTheme = windowsTheme;
    windowElement.dataset.theme = windowsTheme;
    updateVisualPreviews();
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
  if (touchedTweaks.size) scheduleLiveSettingsApply();
});

window.addEventListener("error", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.message}`;
});

window.addEventListener("unhandledrejection", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.reason?.message || event.reason}`;
});
