const status = document.getElementById("status");
const pages = [...document.querySelectorAll(".page")];
const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
const settingsList = document.getElementById("settings-list");
const applyButton = document.getElementById("apply-button");
const stepIndicator = document.getElementById("step-indicator");
const progressFill = document.getElementById("progress-fill");
const stepCounter = document.getElementById("step-counter");
const wizardSteps = [
  "theme",
  "extensions",
  "hidden-files",
  "clipboard",
  "this-pc",
  "wallpaper",
  "equalizer",
];
const stepTitles = [
  "Выбор темы",
  "Расширения файлов",
  "Скрытые файлы",
  "История буфера обмена",
  "Проводник",
  "Обои рабочего стола",
  "Эквалайзер",
];
const progressBar = stepIndicator.querySelector(".progress");
const systemSettings = [
  ["show-hidden-files", "Показывать скрытые файлы", "show_hidden_files"],
  ["clipboard-history", "История буфера обмена (Win + V)", "clipboard_history"],
  ["explorer-this-pc", "Открывать проводник в разделе «Этот компьютер»", "explorer_this_pc"],
];
progressBar.setAttribute("aria-valuemax", wizardSteps.length);
let ready = false;
let applying = false;
let completed = false;
let selectedWallpaper = null;

function showPage(name) {
  const targetPage = pages.find((page) => page.dataset.page === name);
  if (!targetPage) {
    status.textContent = `Неизвестный шаг настройки: ${name}`;
    return;
  }

  pages.forEach((page) => {
    const active = page === targetPage;
    page.hidden = !active;
    page.classList.toggle("active", active);
  });

  const step = wizardSteps.indexOf(name);
  const isWizardStep = step !== -1;
  stepIndicator.hidden = !isWizardStep;
  if (isWizardStep) {
    stepCounter.textContent = `ШАГ ${step + 1} ИЗ ${wizardSteps.length} · ${stepTitles[step].toUpperCase()}`;
    progressFill.style.width = `${((step + 1) / wizardSteps.length) * 100}%`;
    progressBar.setAttribute("aria-valuenow", step + 1);
  }
  status.textContent = "";
  if (name === "summary") renderSummary();
  if (name === "wallpaper") updateWallpaperName();
}

function selectedSettings() {
  const theme = themeInputs.find((input) => input.checked)?.value;
  const settings = theme ? [theme] : [];
  if (document.getElementById("show-extensions").checked) {
    settings.push("show_extensions");
  }
  systemSettings.forEach(([inputId, , tweakId]) => {
    if (document.getElementById(inputId).checked) settings.push(tweakId);
  });
  return settings;
}

function settingRow(label, control, description) {
  const item = document.createElement("li");
  const editor = document.createElement("div");
  editor.className = "setting-editor";
  const text = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = label;
  text.append(title);
  if (description) {
    const detail = document.createElement("small");
    detail.className = "setting-value";
    detail.textContent = description;
    text.append(detail);
  }
  editor.append(text, control);
  item.append(editor);
  settingsList.append(item);
}

function renderSummary() {
  settingsList.replaceChildren();

  const theme = themeInputs.find((input) => input.checked)?.value;
  const themeSelect = document.createElement("select");
  themeSelect.setAttribute("aria-label", "Тема Windows");
  [
    ["dark_theme", "Тёмная"],
    ["light_theme", "Светлая"],
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === theme;
    themeSelect.append(option);
  });
  themeSelect.disabled = applying;
  themeSelect.addEventListener("change", () => {
    themeInputs.forEach((input) => {
      input.checked = input.value === themeSelect.value;
    });
    markSettingsChanged();
    renderSummary();
  });
  settingRow("Тема Windows", themeSelect);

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

  applyButton.disabled = !ready || !theme || applying;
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
  selectedWallpaper = null;
  completed = false;
  document.getElementById("summary-title").textContent = "Проверьте настройки";
  document.getElementById("summary-description").textContent =
    "Настройки можно изменить здесь или вернуться к предыдущим шагам.";
  applyButton.hidden = false;
  applyButton.textContent = "Применить настройки";
  updateWallpaperName();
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

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.next === "extensions" && !themeInputs.some((input) => input.checked)) {
      status.textContent = "Сначала выберите тему.";
      return;
    }
    showPage(button.dataset.next);
  });
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.back));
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
document.getElementById("start-over-button").addEventListener("click", startOver);

applyButton.addEventListener("click", async () => {
  if (!ready || applying) return;
  applying = true;
  document.querySelectorAll("button, input, select").forEach((control) => {
    control.disabled = true;
  });
  status.textContent = "Применение настроек...";
  try {
    const result = await window.pywebview.api.apply_settings(
      selectedSettings(),
      selectedWallpaper,
    );
    completed = true;
    document.getElementById("summary-title").textContent = "Настройка завершена!";
    document.getElementById("summary-description").textContent = result;
    applyButton.hidden = true;
    status.textContent = "Все выбранные настройки успешно применены.";
  } catch (error) {
    status.textContent = `Не удалось применить настройки: ${error.message || error}`;
  } finally {
    applying = false;
    document.querySelectorAll("button, input, select").forEach((control) => {
      control.disabled = false;
    });
    renderSummary();
    if (completed) applyButton.hidden = true;
  }
});

document.getElementById("appearance-toggle").addEventListener("click", () => {
  const windowElement = document.querySelector(".window");
  windowElement.dataset.theme = windowElement.dataset.theme === "light" ? "dark" : "light";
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

window.addEventListener("pywebviewready", () => {
  ready = true;
  renderSummary();
  status.textContent = "Готовы к настройке.";
});

window.addEventListener("error", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.message}`;
});

window.addEventListener("unhandledrejection", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.reason?.message || event.reason}`;
});
